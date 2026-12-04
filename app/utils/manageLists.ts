// Pure helpers for the Manage lists: dates, filter chips, the inbox blocks and the next item in the review queue.
// No Nuxt imports, so tests reach them directly.
import { KIND_LABEL, STATUS_LABEL, reviewKey, type ItemStatus, type ManageKind } from '#shared/utils/manage'
import type { ManageListItem, ReviewQueueItem } from '#shared/types/manage'

export interface ListChip {
  value: string
  label: string
  count?: number
}

const short = (d: Date, year = true) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) })

/** An item's date for a list row: the day of an event, otherwise when it last changed. */
export function manageItemDate(item: { date?: string | null; updatedAt: string | null }): string {
  if (item.date) return short(new Date(`${item.date}T12:00:00`))
  return item.updatedAt ? `Updated ${short(new Date(item.updatedAt))}` : ''
}

/** A queue row's detail line: kind, organization, who sent it, when. */
export function queueMeta(item: ReviewQueueItem): string {
  return [
    KIND_LABEL[item.kind].one,
    item.partner?.name,
    item.submitter?.name,
    item.updatedAt ? short(new Date(item.updatedAt), false) : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Chips for the kinds present in `items`, in the usual kind order, with counts. */
export function kindChips(items: { kind: ManageKind }[], plural = true): ListChip[] {
  const counts = new Map<ManageKind, number>()
  for (const i of items) counts.set(i.kind, (counts.get(i.kind) ?? 0) + 1)
  return (Object.keys(KIND_LABEL) as ManageKind[])
    .filter((k) => counts.has(k))
    .map((k) => ({ value: k, label: plural ? KIND_LABEL[k].many : KIND_LABEL[k].one, count: counts.get(k) }))
}

/** A status group for the chips: withdrawn covers both retired statuses. */
export const statusGroup = (status: ItemStatus | string) =>
  status === 'archived' || status === 'deleted' ? 'withdrawn' : status

export function statusChips(items: { status: ItemStatus | string }[]): ListChip[] {
  const order = ['draft', 'in_review', 'published', 'withdrawn']
  const counts = new Map<string, number>()
  for (const i of items) counts.set(statusGroup(i.status), (counts.get(statusGroup(i.status)) ?? 0) + 1)
  return order
    .filter((s) => counts.has(s))
    .map((s) => ({
      value: s,
      label: s === 'withdrawn' ? 'Withdrawn' : STATUS_LABEL[s as ItemStatus],
      count: counts.get(s),
    }))
}

/** The organization a queue item belongs to, as a chip value: the partner id, or `none`. */
export const queueOrg = (item: { partner: { id: number } | null }) => (item.partner ? String(item.partner.id) : 'none')

export function orgChips(items: ReviewQueueItem[]): ListChip[] {
  const seen = new Map<string, ListChip>()
  for (const i of items) {
    const value = queueOrg(i)
    const chip = seen.get(value) ?? { value, label: i.partner?.name ?? 'No organization', count: 0 }
    chip.count!++
    seen.set(value, chip)
  }
  // Organizations by name, "No organization" last.
  return [...seen.values()].sort((a, b) =>
    a.value === 'none' ? 1 : b.value === 'none' ? -1 : a.label.localeCompare(b.label),
  )
}

/** What an imported row says about where it came from: "Imported · ChamberMaster / GrowthZone". */
export const importedMark = (item: { importedFrom?: { name: string } | null }) =>
  item.importedFrom ? `Imported · ${item.importedFrom.name}` : 'Imported'

/**
 * Chips for the connections in the queue ("calendars"), so staff can pick one feed's batch. Each is the connection's
 * label (or the provider's name) and its organization. Empty when nothing in `items` was imported.
 */
export function sourceChips(items: ReviewQueueItem[]): ListChip[] {
  const seen = new Map<string, ListChip>()
  for (const i of items) {
    if (!i.source) continue
    const name = i.importedFrom?.label || i.importedFrom?.name || 'Imported calendar'
    const chip = seen.get(i.source) ?? {
      value: i.source,
      label: i.partner ? `${name} · ${i.partner.name}` : name,
      count: 0,
    }
    chip.count!++
    seen.set(i.source, chip)
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label))
}

export interface QueueFilter {
  kind?: string
  org?: string
  /** A connection id (`source_integration`). */
  source?: string
}

export function filterQueue<T extends ReviewQueueItem>(items: T[], f: QueueFilter): T[] {
  return items.filter(
    (i) => (!f.kind || i.kind === f.kind) && (!f.org || queueOrg(i) === f.org) && (!f.source || i.source === f.source),
  )
}

/** The `?kind=&org=` query that keeps a queue filter across the item pages. */
export function queueQuery(f: QueueFilter): Record<string, string> {
  const q: Record<string, string> = {}
  if (f.kind) q.kind = f.kind
  if (f.org) q.org = f.org
  if (f.source) q.source = f.source
  return q
}

/**
 * The item to open after deciding `current`: the next one after it in the queue as it was (`before`) that is still
 * waiting (`after`), else the first other item still waiting, else null (back to the queue). Both lists already
 * filtered the same way.
 */
export function nextInQueue<T extends { kind: string; id: string | number }>(
  before: T[],
  after: T[],
  current: { kind: string; id: string | number },
): T | null {
  const cur = reviewKey(current)
  const waiting = new Set(after.map(reviewKey))
  const at = before.findIndex((x) => reviewKey(x) === cur)
  const later = at >= 0 ? before.slice(at + 1).find((x) => waiting.has(reviewKey(x))) : undefined
  return later ?? after.find((x) => reviewKey(x) !== cur) ?? null
}

/**
 * Whether an item is a draft staff sent back (its newest review entry is a return): the same rule the lists use for
 * `returnNote`, for a single item and its history (newest first).
 */
export const isReturned = (item: { status: string; history: { action: string }[] }) =>
  item.status === 'draft' && item.history[0]?.action === 'returned'

/** The overview's blocks from a person's own items (staff's queue is added by the page). */
export function inboxBlocks(items: ManageListItem[]) {
  return {
    returned: items.filter((i) => i.status === 'draft' && !!i.returnNote),
    inReview: items.filter((i) => i.status === 'in_review'),
    drafts: items.filter((i) => i.status === 'draft' && !i.returnNote),
    done: items.filter((i) => i.status !== 'draft' && i.status !== 'in_review'),
  }
}
