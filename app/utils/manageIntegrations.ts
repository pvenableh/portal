// Pure helpers for /manage/partner/<id>/integrations: the words on each connection, the request bodies, and the calls
// (the routes under /api/manage/partners/<id>/integrations, docs/manage-upgrade-plan.md §8). No Nuxt state, so tests
// reach them directly; the styleguide swaps `IntegrationApi` for mocks.
import type {
  IntegrationProviderId,
  IntegrationProviderInfo,
  IntegrationSyncResult,
  IntegrationTestResult,
  ManageIntegration,
} from '#shared/types/integrations'

export interface IntegrationCreateBody {
  provider: IntegrationProviderId
  label: string | null
  config: Record<string, string | number>
  secret?: string
}

export interface IntegrationRemoved {
  retired: number
  kept: number
}

/** Everything the screen asks the server to do. */
export interface IntegrationApi {
  /** Test a connection that isn't saved yet. */
  test(body: IntegrationCreateBody): Promise<IntegrationTestResult>
  create(body: IntegrationCreateBody): Promise<ManageIntegration>
  update(
    id: string,
    body: { status?: 'active' | 'paused'; secret?: string; label?: string | null },
  ): Promise<ManageIntegration>
  /** Test a saved connection with its stored settings and key. */
  check(id: string): Promise<IntegrationTestResult>
  sync(id: string): Promise<IntegrationSyncResult>
  remove(id: string): Promise<IntegrationRemoved>
}

export function integrationApi(partner: number): IntegrationApi {
  const base = `/api/manage/partners/${partner}/integrations`
  return {
    test: (body) => $fetch<IntegrationTestResult>(`${base}/test`, { method: 'POST', body }),
    create: (body) => $fetch<ManageIntegration>(base, { method: 'POST', body }),
    update: (id, body) => $fetch<ManageIntegration>(`${base}/${id}`, { method: 'PATCH', body }),
    check: (id) => $fetch<IntegrationTestResult>(`${base}/${id}/test`, { method: 'POST' }),
    sync: (id) => $fetch<IntegrationSyncResult>(`${base}/${id}/sync`, { method: 'POST' }),
    remove: (id) => $fetch<IntegrationRemoved>(`${base}/${id}`, { method: 'DELETE' }),
  }
}

export const PROVIDER_ICON: Record<IntegrationProviderId, string> = {
  chambermaster: 'building-2',
  ical: 'calendar-days',
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "just now", "5 minutes ago", "3 hours ago", "yesterday", "Dec 3". */
export function ago(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  const s = Math.round((now.getTime() - then.getTime()) / 1000)
  if (Number.isNaN(s)) return ''
  if (s < 60) return 'just now'
  if (s < 3600) return `${plural(Math.floor(s / 60), 'minute')} ago`
  if (s < 86_400) return `${plural(Math.floor(s / 3600), 'hour')} ago`
  if (s < 172_800) return 'yesterday'
  return then.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(then.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}

/** The connection's name in a list: its label, or the provider's name. */
export const integrationTitle = (item: Pick<ManageIntegration, 'label' | 'providerName'>) =>
  item.label || item.providerName

/** "Synced 3 hours ago · 42 events" or "Not synced yet". */
export function syncLine(item: Pick<ManageIntegration, 'lastSyncAt' | 'lastSyncCount'>, now?: Date): string {
  if (!item.lastSyncAt) return 'Not synced yet'
  const count = item.lastSyncCount == null ? '' : ` · ${plural(item.lastSyncCount, 'event')}`
  return `Synced ${ago(item.lastSyncAt, now)}${count}`
}

/** The reason a connection needs attention, or what paused means, in words. Null when all is well. */
export function statusNote(item: Pick<ManageIntegration, 'status' | 'lastError'>): string | null {
  if (item.status === 'paused') return 'Paused: nothing is imported until it’s resumed.'
  if (item.status === 'error') {
    return `${item.lastError ?? 'The last syncs failed.'} It stopped syncing after three failures in a row: fix it, then sync now or resume it.`
  }
  // Active, but the last run failed (fewer than three in a row): still syncing on the schedule.
  return item.lastError ? `The last sync failed: ${item.lastError}` : null
}

/** How a stored key shows: "•••• 1234", or why there's nothing to show. Null for a provider without a key. */
export function keyHint(item: Pick<ManageIntegration, 'hasSecret' | 'secretLast4'>): string | null {
  if (item.hasSecret === undefined) return null
  if (!item.hasSecret) return 'No key stored'
  return item.secretLast4 ? `•••• ${item.secretLast4}` : 'Stored (can’t be shown: replace it if syncs fail)'
}

/** The fields a provider asks for, split: its settings, and its key (the one `secret` field, if any). */
export function providerFields(provider: IntegrationProviderInfo) {
  return {
    settings: provider.fields.filter((f) => f.kind !== 'secret'),
    secret: provider.fields.find((f) => f.kind === 'secret') ?? null,
  }
}

/** The create (and test) body from the form's strings. Numbers stay strings when they aren't numbers: the server says so. */
export function connectBody(
  provider: IntegrationProviderInfo,
  values: Record<string, string>,
  label: string,
): IntegrationCreateBody {
  const { settings, secret } = providerFields(provider)
  const config: Record<string, string | number> = {}
  for (const f of settings) {
    const raw = (values[f.key] ?? '').trim()
    if (!raw) continue
    config[f.key] = f.kind === 'number' && /^\d+$/.test(raw) ? Number(raw) : raw
  }
  const key = secret ? (values[secret.key] ?? '').trim() : ''
  return { provider: provider.id, label: label.trim() || null, config, ...(key ? { secret: key } : {}) }
}

/** What a test found, in a sentence. */
export function testLine(result: IntegrationTestResult): string {
  if (!result.ok) return result.message ?? 'That didn’t work. Check the details and try again.'
  return result.count
    ? `It works: ${plural(result.count, 'upcoming event')} found.`
    : 'It works, but there are no upcoming events in it right now.'
}

/** After a sync now. */
export function syncResultLine(result: IntegrationSyncResult): string {
  if (!result.ok) return result.error ?? 'That sync failed.'
  const changes = [
    result.created && `${result.created} new`,
    result.updated && `${result.updated} updated`,
    result.retired && `${result.retired} withdrawn`,
  ].filter(Boolean)
  return changes.length
    ? `Synced: ${changes.join(', ')}. New and changed events wait for SO-TIER review.`
    : `Synced: nothing changed (${plural(result.fetched, 'upcoming event')}).`
}

/** What removing a connection does, before it happens (the route's rules, integrations/manage.ts). */
export const REMOVE_EXPLAINED =
  'Its events that aren’t live yet (drafts and those waiting for review) are withdrawn. Its live events stay on the site as ordinary events your organization edits here. Nothing changes in the other calendar.'

/** After removing: the route's `retired` and `kept`. */
export function removedLine({ retired, kept }: IntegrationRemoved): string {
  return `Removed. ${plural(retired, 'unapproved event')} withdrawn, ${plural(kept, 'live event')} kept as your own.`
}
