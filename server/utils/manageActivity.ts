import { aggregate } from '@directus/sdk'
import { z } from 'zod'
import { type ManageKind, COLLECTION_KIND, KIND_COLLECTION, KIND_TITLE_FIELD, MANAGE_KINDS } from '#shared/utils/manage'
import { type ActivityAction, type ActivityEntry, type ActivityResponse, ACTIVITY_ACTIONS } from '#shared/types/manage'

// Workspace activity for portal admins (/manage/activity): everything the review trail (`portal_reviews`) and the
// partner links (`partner_members`) record, newest first, with names and titles filled in. Read-only, through the
// Portal Server account, which reads both (docs/directus/portal-schema.md §4). Nothing here writes to Directus.
//
// Sources and what they become:
//   portal_reviews (submitted, approved, returned, unpublished, archived) on a content collection → that action
//   portal_reviews `submitted` on `partners` (a live profile edit, managePartners.ts)              → profile_edited
//   portal_reviews approved / unpublished / archived on `partners` (an admin's status change)      → that action
//   partner_members created (active or pending) / set to removed                                  → linked / unlinked

type Loose = any

export const PAGE_SIZE = 50
const LINK_LIMIT = 2000

export const activityQuery = z.object({
  action: z.enum(ACTIVITY_ACTIONS as [ActivityAction, ...ActivityAction[]]).optional(),
  kind: z.enum([...MANAGE_KINDS, 'partner'] as [string, ...string[]]).optional(),
  person: z.uuid().optional(),
  before: z.iso.datetime({ offset: true }).optional(),
})
export type ActivityQuery = z.output<typeof activityQuery>

export interface ReviewRow {
  id: string
  target_collection: string | null
  target_item: string | null
  action: string | null
  note: string | null
  by: string | null
  date_created: string | null
}

export interface LinkRow {
  id: string
  user: string | null
  partner: number | string | null
  role: string | null
  status: string | null
  invited_by: string | null
  date_created: string | null
  date_updated: string | null
}

export interface ActivityLookups {
  users: Map<string, { id: string; name: string; email: string | null; avatar?: string | null }>
  /** `<collection>:<id>` → title. */
  titles: Map<string, string>
  partners: Map<number, { name: string; slug: string | null; published: boolean; logo?: string | null }>
}

const REVIEW_ACTIONS = new Set(['submitted', 'approved', 'returned', 'unpublished', 'archived'])
/** What a portal_reviews row shows as: on `partners`, `submitted` is a live profile edit. */
export function reviewAction(collection: string | null, action: string): ActivityAction {
  return collection === 'partners' && action === 'submitted' ? 'profile_edited' : (action as ActivityAction)
}

/** Which sources a filter needs: links are only people events, partner profile edits only partner events. */
export function sourcesFor(q: Pick<ActivityQuery, 'action' | 'kind'>) {
  const linkAction = q.action === 'linked' || q.action === 'unlinked'
  // Partners have profile edits and admin status changes in the review trail, never submissions or returns.
  const reviews = !linkAction && !(q.kind === 'partner' && (q.action === 'submitted' || q.action === 'returned'))
  const links = (!q.action || linkAction) && (!q.kind || q.kind === 'partner')
  return { reviews, links }
}

/** The Directus filter for portal_reviews under a query. */
export function reviewFilter(q: ActivityQuery): Record<string, unknown> {
  const and: Record<string, unknown>[] = []
  if (q.before) and.push({ date_created: { _lt: q.before } })
  if (q.person) and.push({ by: { _eq: q.person } })
  if (q.action === 'profile_edited')
    and.push({ target_collection: { _eq: 'partners' } }, { action: { _eq: 'submitted' } })
  else if (q.action === 'submitted')
    and.push({ action: { _eq: 'submitted' } }, { target_collection: { _neq: 'partners' } })
  else if (q.action) and.push({ action: { _eq: q.action } })
  if (q.kind === 'partner') and.push({ target_collection: { _eq: 'partners' } })
  else if (q.kind) and.push({ target_collection: { _eq: KIND_COLLECTION[q.kind as ManageKind] } })
  return and.length ? { _and: and } : {}
}

/** The Directus filter for partner_members under a query (the time is checked again after shaping). */
export function linkFilter(q: ActivityQuery): Record<string, unknown> {
  const and: Record<string, unknown>[] = []
  if (q.before) and.push({ _or: [{ date_updated: { _lt: q.before } }, { date_created: { _lt: q.before } }] })
  if (q.person) and.push({ _or: [{ invited_by: { _eq: q.person } }, { user: { _eq: q.person } }] })
  if (q.action === 'unlinked') and.push({ status: { _eq: 'removed' } })
  if (q.action === 'linked') and.push({ status: { _in: ['active', 'pending'] } })
  return and.length ? { _and: and } : {}
}

const time = (at: string | null) => (at ? Date.parse(at) : 0)

/** Review rows and link rows → entries, newest first. Pure: the lookups are read beforehand. */
export function buildActivity(reviews: ReviewRow[], links: LinkRow[], look: ActivityLookups): ActivityEntry[] {
  const out: ActivityEntry[] = []

  for (const r of reviews) {
    if (!r.action || !REVIEW_ACTIONS.has(r.action) || !r.target_collection || !r.target_item) continue
    const by = r.by ? (look.users.get(r.by) ?? null) : null
    if (r.target_collection === 'partners') {
      const pid = Number(r.target_item)
      const p = look.partners.get(pid)
      out.push({
        id: `review:${r.id}`,
        action: reviewAction(r.target_collection, r.action),
        at: r.date_created,
        by,
        target: {
          kind: 'partner',
          id: r.target_item,
          title: p?.name ?? `Partner ${r.target_item}`,
          href: p?.slug && p.published ? `/partners/${p.slug}` : null,
          logo: p?.logo ?? null,
        },
        subject: null,
        note: r.note,
      })
      continue
    }
    const kind = COLLECTION_KIND[r.target_collection as keyof typeof COLLECTION_KIND] ?? null
    const title = look.titles.get(`${r.target_collection}:${r.target_item}`)
    out.push({
      id: `review:${r.id}`,
      action: r.action as ActivityAction,
      at: r.date_created,
      by,
      target: {
        kind,
        id: r.target_item,
        title: title ?? 'Removed item',
        href: kind && title !== undefined ? `/manage/review/${kind}/${r.target_item}` : null,
      },
      subject: null,
      note: r.note,
    })
  }

  for (const l of links) {
    if (!l.user || l.partner == null) continue
    const removed = l.status === 'removed'
    const pid = Number(l.partner)
    const p = look.partners.get(pid)
    const person = look.users.get(l.user)
    out.push({
      id: `link:${l.id}`,
      action: removed ? 'unlinked' : 'linked',
      // A removal is the row's last change; a link is when it was made (or re-made, which also stamps date_updated).
      at: removed ? (l.date_updated ?? l.date_created) : (l.date_updated ?? l.date_created),
      // partner_members records who invited, not who removed.
      by: !removed && l.invited_by ? (look.users.get(l.invited_by) ?? null) : null,
      target: {
        kind: 'partner',
        id: String(pid),
        title: p?.name ?? `Partner ${pid}`,
        href: p?.slug && p.published ? `/partners/${p.slug}` : null,
        logo: p?.logo ?? null,
      },
      subject: { id: l.user, name: person?.name ?? 'Unnamed account', avatar: person?.avatar ?? null },
      note:
        l.status === 'pending'
          ? `Invited as ${l.role ?? 'editor'}, not accepted yet.`
          : removed
            ? null
            : `As ${l.role ?? 'editor'}.`,
    })
  }

  return out.sort((a, b) => time(b.at) - time(a.at))
}

/** The page of entries to return and the cursor for the next one. */
export function pageOf(entries: ActivityEntry[], before: string | undefined, more: boolean) {
  const cut = before ? Date.parse(before) : Infinity
  const older = entries.filter((e) => time(e.at) < cut)
  const list = older.slice(0, PAGE_SIZE)
  const last = list.at(-1)
  return { entries: list, next: (more || older.length > PAGE_SIZE) && last?.at ? last.at : null }
}

// ── Reads (server account) ───────────────────────────────────────────────────────────────────────────────────────

async function titles(reviews: ReviewRow[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const byCollection = new Map<string, Set<string>>()
  for (const r of reviews) {
    if (!r.target_collection || !r.target_item || r.target_collection === 'partners') continue
    if (!COLLECTION_KIND[r.target_collection as keyof typeof COLLECTION_KIND]) continue
    const set = byCollection.get(r.target_collection) ?? new Set()
    set.add(r.target_item)
    byCollection.set(r.target_collection, set)
  }
  await Promise.all(
    [...byCollection].map(async ([collection, ids]) => {
      const kind = COLLECTION_KIND[collection as keyof typeof COLLECTION_KIND]
      const field = KIND_TITLE_FIELD[kind]
      const rows = await serverRows<Record<string, unknown>>(collection, {
        fields: ['id', field],
        filter: { id: { _in: [...ids] } },
        limit: -1,
      }).catch((err) => {
        console.warn(`[manage] activity titles ${collection}:`, directusError(err).message ?? err)
        return []
      })
      for (const row of rows) {
        out.set(`${collection}:${row.id}`, String(row[field] ?? '').trim() || 'Untitled')
      }
    }),
  )
  return out
}

async function partnerInfo(ids: number[]) {
  const list = [...new Set(ids.filter((i) => Number.isInteger(i) && i > 0))]
  const out: ActivityLookups['partners'] = new Map()
  if (!list.length) return out
  const rows = await serverRows<{
    id: number
    partner: string
    slug: string | null
    status: string | null
    logo: string | null
  }>('partners', {
    fields: ['id', 'partner', 'slug', 'status', 'logo'],
    filter: { id: { _in: list } },
    limit: -1,
  }).catch(() => [])
  for (const r of rows) {
    out.set(Number(r.id), { name: r.partner, slug: r.slug, published: r.status === 'published', logo: r.logo })
  }
  return out
}

async function count(collection: string, filter: Record<string, unknown>, groupBy?: string[]) {
  try {
    return (await getDirectus().request(
      aggregate(collection as Loose, { aggregate: { count: '*' }, groupBy, query: { filter } } as Loose),
    )) as Record<string, unknown>[]
  } catch (err) {
    console.warn(`[manage] activity count ${collection}:`, directusError(err).message ?? err)
    return []
  }
}

async function summary(): Promise<Pick<ActivityResponse, 'last30' | 'waiting'>> {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  const [reviews, created, removed, ...waiting] = await Promise.all([
    count('portal_reviews', { date_created: { _gte: since } }, ['action', 'target_collection']),
    count('partner_members', { date_created: { _gte: since }, status: { _in: ['active', 'pending'] } }),
    count('partner_members', { date_updated: { _gte: since }, status: { _eq: 'removed' } }),
    ...MANAGE_KINDS.map((k) => count(KIND_COLLECTION[k], { status: { _eq: 'in_review' } })),
  ])
  const last30: ActivityResponse['last30'] = {}
  const add = (a: ActivityAction, n: unknown) => {
    const v = Number(n)
    if (Number.isFinite(v) && v > 0) last30[a] = (last30[a] ?? 0) + v
  }
  for (const r of reviews) {
    const a = r.action as string
    if (!REVIEW_ACTIONS.has(a)) continue
    add(reviewAction(r.target_collection as string | null, a), r.count)
  }
  add('linked', created[0]?.count)
  add('unlinked', removed[0]?.count)
  return { last30, waiting: waiting.reduce((n, rows) => n + (Number(rows[0]?.count) || 0), 0) }
}

export async function readActivity(ctx: ManageContext, raw: unknown): Promise<ActivityResponse> {
  requireAdmin(ctx)
  const parsed = activityQuery.safeParse(raw ?? {})
  if (!parsed.success) badInput(parsed.error)
  const q = parsed.data
  const use = sourcesFor(q)

  const [reviews, links, stats] = await Promise.all([
    use.reviews
      ? serverRows<ReviewRow>('portal_reviews', {
          fields: ['id', 'target_collection', 'target_item', 'action', 'note', 'by', 'date_created'],
          filter: reviewFilter(q),
          sort: ['-date_created'],
          limit: PAGE_SIZE + 1,
        }).catch((err) => directusFailed(err, 'read the activity'))
      : Promise.resolve([] as ReviewRow[]),
    use.links
      ? serverRows<LinkRow>('partner_members', {
          fields: ['id', 'user', 'partner', 'role', 'status', 'invited_by', 'date_created', 'date_updated'],
          // A few hundred rows at most, and date_updated is empty on rows never changed (it would sort first), so all
          // of them are read and ordered here.
          filter: linkFilter(q),
          limit: LINK_LIMIT,
        }).catch((err) => directusFailed(err, 'read the activity'))
      : Promise.resolve([] as LinkRow[]),
    q.before ? Promise.resolve({ last30: {}, waiting: 0 }) : summary(),
  ])

  const userIds = [...reviews.map((r) => r.by ?? ''), ...links.flatMap((l) => [l.user ?? '', l.invited_by ?? ''])]
  const partnerIds = [
    ...reviews.filter((r) => r.target_collection === 'partners').map((r) => Number(r.target_item)),
    ...links.map((l) => Number(l.partner)),
  ]
  const [users, itemTitles, partners] = await Promise.all([
    manageUserNames(userIds),
    titles(reviews),
    partnerInfo(partnerIds),
  ])

  const all = buildActivity(reviews, links, { users, titles: itemTitles, partners })
  const more = reviews.length > PAGE_SIZE
  return { ...pageOf(all, q.before, more), ...stats }
}
