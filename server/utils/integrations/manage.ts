import type {
  IntegrationProviderId,
  IntegrationSyncResult,
  IntegrationTestResult,
  ManageIntegration,
  ManageIntegrationList,
} from '#shared/types/integrations'
import { INTEGRATION_LIMITS, integrationCreateInput, integrationUpdateInput } from '#shared/utils/integrations'
import { canUsePartner } from '#shared/utils/manage'
import { badInput, manageLimit, type ManageContext } from '../manage'
import {
  IntegrationsKeyError,
  decryptSecret,
  encryptSecret,
  integrationsKey,
  secretContext,
  secretLast4,
} from './crypto'
import type { FeedDeps } from './feed'
import { integrationProvider, providerInfo, type ProviderLookup } from './providers'
import { directusIntegrationStore, type IntegrationRow, type IntegrationStore } from './store'
import { emailOwnersAboutFailure } from './notify'
import { syncIntegration, type SyncDeps } from './sync'
import type { IntegrationProvider } from './types'

// The /api/manage/partners/<id>/integrations routes (docs/manage-upgrade-plan.md §8, "Who").
//
// - The partner's `owner` (partner_members.role) and portal staff may add, change, test, sync and remove connections.
// - An `editor` of the partner may read their status: no settings, no key hint, no changes (403).
// - Anyone else gets 404, as for every other partner route.
// A key is never returned: only whether one is stored and its last four characters, and only to people who may manage.
// Every change is one line in the review trail (portal_reviews on the partner), so it shows in Activity.

export interface IntegrationDeps {
  store: IntegrationStore
  providers: ProviderLookup
  feed?: Partial<FeedDeps>
  now?: () => Date
  /** The integrations key (null = not set). Read from the environment when not given. */
  key?: () => Buffer | null
  /** Told once when a sync turns a connection to `error` (the owners' email). Tests leave it out. */
  notify?: SyncDeps['notify']
}

export const integrationDeps = (): IntegrationDeps => ({
  store: directusIntegrationStore(),
  providers: integrationProvider,
  notify: emailOwnersAboutFailure,
})

type Ctx = Pick<ManageContext, 'event' | 'me' | 'actor' | 'staff'>
type Access = 'manage' | 'view'

const unknownPartner = () => createError({ statusCode: 404, message: 'Unknown organization.' })
const unknownIntegration = () => createError({ statusCode: 404, message: 'That connection doesn’t exist.' })

/** What this person may do with the partner's connections. 404 for anyone who isn't its person or staff. */
export async function integrationAccess(ctx: Ctx, partner: number, store: IntegrationStore): Promise<Access> {
  if (ctx.staff) return 'manage'
  if (!canUsePartner(ctx.actor, partner)) throw unknownPartner()
  const role = await store.memberRole(ctx.me, partner)
  if (!role) throw unknownPartner()
  return role === 'owner' ? 'manage' : 'view'
}

async function requireManage(ctx: Ctx, partner: number, store: IntegrationStore) {
  if ((await integrationAccess(ctx, partner, store)) !== 'manage') {
    throw createError({ statusCode: 403, message: 'Only the organization’s owner can change its connections.' })
  }
}

function readKey(deps: IntegrationDeps): Buffer | null {
  try {
    return deps.key ? deps.key() : integrationsKey()
  } catch (err) {
    if (err instanceof IntegrationsKeyError) {
      console.error('[integrations] NUXT_INTEGRATIONS_KEY is set but is not 32 bytes')
      return null
    }
    throw err
  }
}

/** Saving a key without NUXT_INTEGRATIONS_KEY is refused outright: it would otherwise be stored readable. */
function encrypt(secret: string, partner: number, provider: string, deps: IntegrationDeps): string {
  const key = readKey(deps)
  if (!key) {
    throw createError({
      statusCode: 503,
      data: { field: 'secret' },
      message: 'Keys can’t be stored yet: NUXT_INTEGRATIONS_KEY isn’t set on this site. Nothing was saved.',
    })
  }
  return encryptSecret(secret, secretContext(partner, provider), key)
}

/** The stored key in the clear, for a test or a sync. Null when there is none. Throws IntegrationsKeyError. */
function decrypt(row: IntegrationRow, deps: IntegrationDeps): string | null {
  if (!row.secret) return null
  return decryptSecret(row.secret, secretContext(row.partner, row.provider), readKey(deps))
}

function hint(row: IntegrationRow, deps: IntegrationDeps): string | null {
  try {
    const plain = decrypt(row, deps)
    return plain ? secretLast4(plain) : null
  } catch {
    return null
  }
}

function toPublic(row: IntegrationRow, access: Access, deps: IntegrationDeps): ManageIntegration {
  const provider = deps.providers(row.provider)
  const item: ManageIntegration = {
    id: row.id,
    provider: row.provider as IntegrationProviderId,
    providerName: provider?.name ?? row.provider,
    label: row.label,
    status: row.status,
    lastSyncAt: row.last_sync_at,
    lastSyncCount: row.last_sync_count,
    lastError: row.last_error,
  }
  if (access !== 'manage') return item
  return { ...item, config: row.config ?? {}, hasSecret: !!row.secret, secretLast4: hint(row, deps) }
}

function parseConfig(provider: IntegrationProvider<any>, input: unknown): Record<string, string | number> {
  const parsed = provider.config.safeParse(input ?? {})
  if (!parsed.success) badInput(parsed.error)
  return parsed.data
}

const describe = (row: Pick<IntegrationRow, 'provider' | 'label'>, deps: IntegrationDeps) =>
  `${deps.providers(row.provider)?.name ?? row.provider}${row.label ? ` “${row.label}”` : ''}`

async function ownRow(partner: number, id: string | undefined, store: IntegrationStore): Promise<IntegrationRow> {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw unknownIntegration()
  const row = await store.get(id)
  // A connection of another organization is "not found", never "not yours".
  if (!row || row.partner !== partner) throw unknownIntegration()
  return row
}

// ── Routes ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** GET …/integrations */
export async function listIntegrations(
  ctx: Ctx,
  partner: number,
  deps: IntegrationDeps = integrationDeps(),
): Promise<ManageIntegrationList> {
  const access = await integrationAccess(ctx, partner, deps.store)
  const rows = await deps.store.list({ partner })
  return {
    partner,
    canManage: access === 'manage',
    secretsReady: readKey(deps) !== null,
    providers: access === 'manage' ? providerInfo() : [],
    items: rows.map((row) => toPublic(row, access, deps)),
  }
}

/** POST …/integrations { provider, label?, config, secret? } */
export async function createIntegration(
  ctx: Ctx,
  partner: number,
  body: unknown,
  deps: IntegrationDeps = integrationDeps(),
): Promise<ManageIntegration> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integration')
  const parsed = integrationCreateInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const input = parsed.data
  const provider = deps.providers(input.provider)!
  const config = parseConfig(provider, input.config)
  if (provider.needsSecret && !input.secret) {
    throw createError({ statusCode: 400, data: { field: 'secret' }, message: 'Add the key.' })
  }
  if (!provider.needsSecret && input.secret) {
    throw createError({ statusCode: 400, data: { field: 'secret' }, message: 'This kind of connection has no key.' })
  }
  if (!(await deps.store.partnerExists(partner))) throw unknownPartner()

  const existing = await deps.store.list({ partner })
  if (existing.length >= INTEGRATION_LIMITS.perPartner) {
    throw createError({ statusCode: 409, message: 'This organization has as many connections as it can have.' })
  }
  const source = provider.sourceKey(config)
  const twin = existing.some((row) => {
    if (row.provider !== provider.id) return false
    const theirs = provider.config.safeParse(row.config ?? {})
    return theirs.success && provider.sourceKey(theirs.data) === source
  })
  if (twin) throw createError({ statusCode: 409, message: 'That feed is already connected.' })

  const secret = input.secret ? encrypt(input.secret, partner, provider.id, deps) : null
  const row = await deps.store.create({
    partner,
    provider: provider.id,
    label: input.label ?? null,
    config,
    secret,
    status: 'active',
    last_sync_at: null,
    last_sync_count: null,
    last_error: null,
    failures: 0,
    created_by: ctx.me,
  })
  await deps.store.log(partner, ctx.me, `Connection added: ${describe(row, deps)}`)
  return toPublic(row, 'manage', deps)
}

/** PATCH …/integrations/<integration> { label?, status?: active | paused, config?, secret? } */
export async function updateIntegration(
  ctx: Ctx,
  partner: number,
  id: string | undefined,
  body: unknown,
  deps: IntegrationDeps = integrationDeps(),
): Promise<ManageIntegration> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integration')
  const row = await ownRow(partner, id, deps.store)
  const parsed = integrationUpdateInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const input = parsed.data
  const provider = deps.providers(row.provider)
  if (!provider) throw createError({ statusCode: 409, message: 'This kind of connection isn’t supported any more.' })

  const patch: Partial<Omit<IntegrationRow, 'id'>> = {}
  const changed: string[] = []
  if (input.label !== undefined && input.label !== row.label) {
    patch.label = input.label
    changed.push('name')
  }
  if (input.config !== undefined) {
    const config = parseConfig(provider, input.config)
    if (provider.sourceKey(config) !== provider.sourceKey(row.config ?? {})) {
      patch.config = config
      changed.push('settings')
    }
  }
  if (input.secret !== undefined) {
    if (!provider.needsSecret) {
      throw createError({ statusCode: 400, data: { field: 'secret' }, message: 'This kind of connection has no key.' })
    }
    patch.secret = encrypt(input.secret, partner, row.provider, deps)
    changed.push('key replaced')
  }
  // Resuming (from paused or from error) starts the failure count again.
  if (input.status !== undefined && input.status !== row.status) {
    patch.status = input.status
    if (input.status === 'active') Object.assign(patch, { failures: 0, last_error: null })
    changed.push(input.status === 'paused' ? 'paused' : 'resumed')
  }
  // New settings or a new key on a connection that had stopped: give it another go.
  if (row.status === 'error' && patch.status === undefined && (patch.config || patch.secret)) {
    Object.assign(patch, { status: 'active', failures: 0, last_error: null })
  }
  if (!changed.length) return toPublic(row, 'manage', deps)

  await deps.store.update(row.id, patch)
  const next = { ...row, ...patch }
  await deps.store.log(partner, ctx.me, `Connection changed: ${describe(next, deps)} (${changed.join(', ')})`)
  return toPublic(next, 'manage', deps)
}

export interface IntegrationRemoved {
  id: string
  removed: true
  /** Its events not yet live (draft, in review), retired with it. */
  retired: number
  /** Its live events, kept: from now on they are ordinary events the organization edits in /manage. */
  kept: number
}

/**
 * DELETE …/integrations/<integration>. What happens to its events, in this order:
 * 1. those not yet live (draft, in review) are retired (`deleted`): nobody approved them, and once the link is gone
 *    nothing would keep them in step with their source;
 * 2. the connection is removed. Directus clears `source_integration` on everything left (ON DELETE SET NULL), so its
 *    live events and the ones retired earlier become ordinary events: editable in /manage, never touched by a sync.
 * If an event can't be retired, the connection is kept, so no half-imported event becomes editable.
 */
export async function deleteIntegration(
  ctx: Ctx,
  partner: number,
  id: string | undefined,
  deps: IntegrationDeps = integrationDeps(),
): Promise<IntegrationRemoved> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integration')
  const row = await ownRow(partner, id, deps.store)
  const own = (await deps.store.events(row.id, row.partner)).filter((e) => e.source_integration === row.id)
  const pending = own.filter((e) => e.status === 'draft' || e.status === 'in_review')
  const kept = own.filter((e) => e.status === 'published').length
  let retired = 0
  for (const event of pending) {
    try {
      await deps.store.updateEvent(event.id, { status: 'deleted' })
      retired++
    } catch {
      console.warn(`[integrations] remove ${row.id}: event ${event.id} not retired; the connection is kept`)
      throw createError({
        statusCode: 502,
        message: 'We couldn’t withdraw the connection’s unapproved events, so it wasn’t removed. Please try again.',
      })
    }
  }
  await deps.store.remove(row.id)
  await deps.store.log(
    partner,
    ctx.me,
    `Connection removed: ${describe(row, deps)} (${retired} unapproved ${retired === 1 ? 'event' : 'events'} withdrawn, ${kept} live kept)`,
  )
  return { id: row.id, removed: true, retired, kept }
}

/** POST …/integrations/test { provider, config, secret? }: try a connection before saving it. Stores nothing. */
export async function testNewIntegration(
  ctx: Ctx,
  partner: number,
  body: unknown,
  deps: IntegrationDeps = integrationDeps(),
): Promise<IntegrationTestResult> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integrationRun')
  const parsed = integrationCreateInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const provider = deps.providers(parsed.data.provider)!
  const config = parseConfig(provider, parsed.data.config)
  if (provider.needsSecret && !parsed.data.secret) {
    throw createError({ statusCode: 400, data: { field: 'secret' }, message: 'Add the key.' })
  }
  return provider.test(config, provider.needsSecret ? parsed.data.secret! : null, {
    feed: deps.feed,
    now: deps.now?.(),
  })
}

/** POST …/integrations/<integration>/test: try a saved connection with its stored key. Changes nothing. */
export async function testIntegration(
  ctx: Ctx,
  partner: number,
  id: string | undefined,
  deps: IntegrationDeps = integrationDeps(),
): Promise<IntegrationTestResult> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integrationRun')
  const row = await ownRow(partner, id, deps.store)
  const provider = deps.providers(row.provider)
  const config = provider?.config.safeParse(row.config ?? {})
  const failed = (message: string): IntegrationTestResult => ({ ok: false, count: 0, sample: [], message })
  if (!provider || !config?.success) return failed('The connection’s settings are incomplete. Enter them again.')
  let secret: string | null = null
  if (provider.needsSecret) {
    try {
      secret = decrypt(row, deps)
    } catch (err) {
      return failed(err instanceof IntegrationsKeyError ? err.message : 'The stored key can’t be read. Enter it again.')
    }
    if (!secret) return failed('The connection has no key. Enter it again.')
  }
  return provider.test(config.data, secret, { feed: deps.feed, now: deps.now?.() })
}

/** POST …/integrations/<integration>/sync: import now. A paused connection has to be resumed first. */
export async function syncIntegrationNow(
  ctx: Ctx,
  partner: number,
  id: string | undefined,
  deps: IntegrationDeps = integrationDeps(),
): Promise<IntegrationSyncResult> {
  await requireManage(ctx, partner, deps.store)
  await manageLimit(ctx, 'integrationRun')
  const row = await ownRow(partner, id, deps.store)
  if (row.status === 'paused') {
    throw createError({ statusCode: 409, message: 'This connection is paused. Resume it to import its events.' })
  }
  const result = await syncIntegration(row, {
    store: deps.store,
    providers: deps.providers,
    feed: deps.feed,
    now: deps.now,
    key: readKey(deps),
    notify: deps.notify,
  })
  const outcome = result.ok
    ? `${result.created} new, ${result.updated} updated, ${result.retired} retired`
    : `failed (${result.error})`
  await deps.store.log(partner, ctx.me, `Connection synced: ${describe(row, deps)}: ${outcome}`)
  return result
}
