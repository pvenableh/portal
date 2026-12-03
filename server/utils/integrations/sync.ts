import type { IntegrationStatus, IntegrationSyncResult, IntegrationSyncSummary } from '#shared/types/integrations'
import { INTEGRATION_LIMITS } from '#shared/utils/integrations'
import { cleanRichText } from '../manageHtml'
import { IntegrationsKeyError, decryptSecret, integrationsKey, secretContext } from './crypto'
import { FeedError, type FeedDeps } from './feed'
import { todayIn } from './normalise'
import { integrationProvider, type ProviderLookup } from './providers'
import type { IntegrationRow, IntegrationStore, StoredEvent } from './store'
import { feedMessage, type IntegrationEvent, type IntegrationFetch } from './types'

// Importing a connection's events (docs/manage-upgrade-plan.md §8, "Sync" and "Review").
//
// What a run does to `events`, matched on `source_integration` + `foreign_key`:
// - an event that is new arrives as `in_review`, like any submission. Nothing here can publish: the Portal Server
//   account may not set `published`, and this code never tries. (`auto_publish` on the row is not read.)
// - an event whose imported fields changed upstream is updated and goes (back) to `in_review`, as an edit of a live
//   item does everywhere else in /manage. One that didn't change is not touched, whatever its status, so an approved
//   event stays live and one that staff returned stays returned until its source changes.
// - an event that staff or an earlier run retired (`deleted`) and that is in the feed again returns to `in_review`.
// - an upcoming event that is no longer in the feed is retired (`deleted`). Past events are left alone, and nothing is
//   retired when the feed was cut at the per-run cap, because then "missing" doesn't mean "gone".
// - the partner's events from the import that ran before connections existed (a foreign key, no connection) are
//   matched by that key instead of being added a second time, and adopted (see `planSync`). They are never retired.
//
// Every write that sets `in_review` also carries `source_integration`, so the review-email Flow can tell an import from
// a person's submission (scripts/directus/portal-flows.mjs skips the former).
//
// A run never throws: one failing feed never stops the others. Three failures in a row set `status: error`, and the
// schedule skips the connection until someone syncs it by hand or resumes it. The moment it turns to `error`, `notify`
// (when given) tells the organization's owners, once: a connection that is already in error is not reported again.

export interface SyncDeps {
  store: IntegrationStore
  providers?: ProviderLookup
  feed?: Partial<FeedDeps>
  now?: () => Date
  /** The integrations key; read from the environment when not given. */
  key?: Buffer | null
  /** Called once when a connection turns to `error` (the routes email the owners: integrations/notify.ts). */
  notify?: (failure: IntegrationFailure) => Promise<void>
}

/** A connection that just stopped syncing: what the owners are told. Never a feed address or a key. */
export interface IntegrationFailure {
  row: IntegrationRow
  /** Why the last run failed, in words for a person. */
  message: string
  failures: number
}

const IMPORTED = [
  'title',
  'date',
  'time',
  'description',
  'location',
  'admission',
  'link',
  'registration_url',
  'contact',
  'contact_email',
] as const

const LEGACY_COMPARED = ['title', 'date', 'time'] as const

type Imported = Record<(typeof IMPORTED)[number], string | null> & { start: string; end: string | null }

/** The live columns are shorter than the /manage form limits: events.description 2000, link 200, registration_url 255. */
const EVENT_COLUMNS = { description: 2000, link: 200, registration_url: 255 } as const

/**
 * A description cleaned to the /manage allowlist that fits its column. One that is too long is cut as plain text (a
 * cut through HTML could leave a tag open) and ends with an ellipsis; the whole text stays on the source's own page.
 */
export function fitDescription(raw: string | null, max: number = EVENT_COLUMNS.description): string | null {
  const clean = cleanRichText(raw)
  if (!clean || clean.length <= max) return clean
  const plain = clean
    .replace(/<\/(p|li|h2|h3|blockquote)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  for (let length = max - 200; length > 0; length -= 200) {
    const cut = plain.slice(0, length).replace(/\s+\S*$/, '')
    const short = cleanRichText(`${cut || plain.slice(0, length)}…`)
    if (short && short.length <= max) return short
  }
  return null
}

const within = (value: string | null, max: number) => (value && value.length <= max ? value : null)

/** The `events` fields of one imported event, each one fit for its column. */
export function eventFields(event: IntegrationEvent): Imported {
  return {
    title: event.title,
    date: event.date,
    time: event.time,
    start: event.start,
    end: event.end,
    description: fitDescription(event.description),
    location: event.location,
    admission: event.admission,
    link: within(event.link, EVENT_COLUMNS.link),
    registration_url: within(event.registrationUrl, EVENT_COLUMNS.registration_url),
    contact: event.contact,
    contact_email: event.contactEmail,
  }
}

/** Stored and incoming values compared as people would: no difference between null and '', "18:30" and "18:30:00". */
function same(field: (typeof IMPORTED)[number], stored: unknown, incoming: string | null): boolean {
  const text = (v: unknown) => (v == null ? '' : String(v).trim())
  if (field === 'date') return text(stored).slice(0, 10) === text(incoming)
  if (field === 'time') return text(stored).slice(0, 5) === text(incoming).slice(0, 5)
  return text(stored) === text(incoming)
}

export interface SyncPlan {
  create: (Imported & { foreign_key: string })[]
  update: { id: number; patch: Imported & { status: 'draft' | 'in_review'; source_integration: string } }[]
  retire: number[]
  unchanged: number
  /** Rows of the old import this run links to the connection (a subset of `update`). */
  adopted: number[]
}

/** Statuses the Portal Server account may write (its `events.update` validation): adoption keeps these as they are. */
const ADOPTABLE = new Set(['draft', 'in_review'])

/**
 * What a run would write for connection `integration`. Pure, so the rules above are tested without a store.
 *
 * Adopting the old import's rows (the 254 events that have a `foreign_key` and no `source_integration`). A feed event
 * matches a stored row when both belong to the connection's partner (the store reads only that partner's rows) and
 * `foreign_key` is equal, exactly (the adapters produce the same key the old ChamberMaster import stored: its EventId).
 * When several rows match, one is chosen: the connection's own row first, then a row that isn't deleted, then the
 * oldest (lowest id); the others are never read again by this connection and are left as they are. The chosen row of
 * the old import is then:
 * - `draft` or `in_review`: adopted now. It gets `source_integration` and the feed's fields, and keeps its status.
 * - `published` or `deleted`: left exactly as it is while its title, date and time match the feed. The Portal Server
 *   account may only write `draft`, `in_review` or `deleted` (its `events.update` validation), so linking a live row
 *   would take it off the site. The first time it changes upstream it is adopted the way every edit of a live item
 *   is: linked, updated and sent to review.
 * Rows of the old import are never retired, linked or not by this run.
 */
export function planSync(
  integration: string,
  existing: StoredEvent[],
  fetched: IntegrationFetch,
  today: string,
): SyncPlan {
  const plan: SyncPlan = { create: [], update: [], retire: [], unchanged: 0, adopted: [] }
  const rank = (row: StoredEvent) =>
    (row.source_integration === integration ? 2 : 0) + (row.status === 'deleted' ? 0 : 1)
  const stored = new Map<string, StoredEvent>()
  for (const row of existing) {
    if (!row.foreign_key) continue
    if (row.source_integration && row.source_integration !== integration) continue
    const have = stored.get(row.foreign_key)
    if (!have || rank(row) > rank(have) || (rank(row) === rank(have) && row.id < have.id)) {
      stored.set(row.foreign_key, row)
    }
  }
  const incoming = new Set<string>()
  for (const event of fetched.events) {
    incoming.add(event.foreignKey)
    const fields = eventFields(event)
    const row = stored.get(event.foreignKey)
    if (!row) {
      plan.create.push({ ...fields, foreign_key: event.foreignKey })
      continue
    }
    const linked = row.source_integration === integration
    if (!linked && ADOPTABLE.has(row.status ?? '')) {
      // Not live yet: adopt it as it stands.
      plan.update.push({
        id: row.id,
        patch: { ...fields, status: row.status as 'draft' | 'in_review', source_integration: integration },
      })
      plan.adopted.push(row.id)
      continue
    }
    // An unlinked live or deleted row is judged on what and when only: its text was stored before imports were
    // cleaned, so it would always look changed.
    const changed = (linked ? IMPORTED : LEGACY_COMPARED).some((f) => !same(f, row[f], fields[f]))
    if (changed || (linked && row.status === 'deleted')) {
      plan.update.push({ id: row.id, patch: { ...fields, status: 'in_review', source_integration: integration } })
      if (!linked) plan.adopted.push(row.id)
    } else plan.unchanged++
  }
  if (!fetched.truncated) {
    for (const row of stored.values()) {
      // Only this connection's own rows are ever retired.
      if (row.source_integration !== integration) continue
      if (incoming.has(row.foreign_key!) || row.status === 'deleted') continue
      if ((row.date ?? '').slice(0, 10) < today) continue
      plan.retire.push(row.id)
    }
  }
  return plan
}

/** `events.url` is a unique slug the Studio's interface fills in; API writes have to bring their own. */
function slug(title: string): string {
  const base = title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${base || 'event'}-${Math.random().toString(36).slice(2, 7)}`
}

function failure(err: unknown): { message: string; code: string } {
  if (err instanceof FeedError) return { message: err.message, code: `feed:${err.code}` }
  if (err instanceof IntegrationsKeyError) return { message: err.message, code: `key:${err.code}` }
  if (err instanceof SyncError) return { message: err.message, code: 'sync' }
  return { message: feedMessage(err), code: 'unexpected' }
}

class SyncError extends Error {}

/**
 * Sync one connection now, whatever its status says (the callers decide whether a paused one may run). Records the
 * outcome on the row and returns it. Never throws.
 */
export async function syncIntegration(row: IntegrationRow, deps: SyncDeps): Promise<IntegrationSyncResult> {
  const now = deps.now?.() ?? new Date()
  const counts = { fetched: 0, created: 0, updated: 0, retired: 0, unchanged: 0 }
  try {
    const provider = (deps.providers ?? integrationProvider)(row.provider)
    if (!provider) throw new SyncError('This kind of connection isn’t supported any more.')
    if (!row.created_by) {
      throw new SyncError('The account that made this connection is gone. Remove it and connect again.')
    }
    const config = provider.config.safeParse(row.config ?? {})
    if (!config.success) throw new SyncError('The connection’s settings are incomplete. Enter them again.')
    let secret: string | null = null
    if (provider.needsSecret) {
      if (!row.secret) throw new SyncError('The connection has no key. Enter it again.')
      const key = deps.key === undefined ? integrationsKey() : deps.key
      secret = decryptSecret(row.secret, secretContext(row.partner, row.provider), key)
    }

    const fetched = await provider.fetchEvents(config.data, secret, { feed: deps.feed, now })
    counts.fetched = fetched.events.length
    const plan = planSync(row.id, await deps.store.events(row.id, row.partner), fetched, todayIn(now))
    counts.unchanged = plan.unchanged

    // One event Directus refuses doesn't cost the rest of the run, but the run still counts as failed.
    let refused = 0
    for (const event of plan.create) {
      try {
        await deps.store.createEvent({
          ...event,
          status: 'in_review',
          url: slug(event.title ?? ''),
          partner: row.partner,
          source_integration: row.id,
          submitted_by: row.created_by,
        })
        counts.created++
      } catch {
        refused++
      }
    }
    for (const { id, patch } of plan.update) {
      try {
        await deps.store.updateEvent(id, patch)
        counts.updated++
      } catch {
        refused++
      }
    }
    for (const id of plan.retire) {
      try {
        await deps.store.updateEvent(id, { status: 'deleted' })
        counts.retired++
      } catch {
        refused++
      }
    }
    if (refused) throw new SyncError(`${refused} ${refused === 1 ? 'event' : 'events'} couldn’t be saved.`)

    const status: IntegrationStatus = row.status === 'error' ? 'active' : row.status
    await deps.store.update(row.id, {
      status,
      last_sync_at: now.toISOString(),
      last_sync_count: counts.fetched,
      last_error: null,
      failures: 0,
    })
    return { id: row.id, ok: true, ...counts, status, error: null }
  } catch (err) {
    const { message, code } = failure(err)
    const failures = (row.failures ?? 0) + 1
    const status: IntegrationStatus =
      failures >= INTEGRATION_LIMITS.failures && row.status !== 'paused' ? 'error' : row.status
    // The code and the row id only: a feed address can carry a private token, and an error can quote a header.
    console.warn(`[integrations] sync failed: ${row.id} (${row.provider}) ${code}, ${failures} in a row`)
    try {
      await deps.store.update(row.id, { status, last_error: message.slice(0, 300), failures })
    } catch {
      console.warn(`[integrations] sync result not recorded: ${row.id}`)
    }
    if (status === 'error' && row.status !== 'error' && deps.notify) {
      try {
        await deps.notify({ row, message, failures })
      } catch {
        console.warn(`[integrations] owners not told about ${row.id}`)
      }
    }
    return { id: row.id, ok: false, ...counts, status, error: message }
  }
}

/** The scheduled run: every active connection, a few at a time, each on its own. */
export async function syncAllIntegrations(deps: SyncDeps, concurrency = 3): Promise<IntegrationSyncSummary> {
  const rows = await deps.store.list({ status: 'active' })
  const results: IntegrationSyncResult[] = []
  let next = 0
  const worker = async () => {
    while (next < rows.length) {
      const row = rows[next++]!
      results.push(await syncIntegration(row, deps))
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, rows.length) }, worker))
  const ok = results.filter((r) => r.ok).length
  return { ran: results.length, ok, failed: results.length - ok, results }
}
