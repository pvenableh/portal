import { createItem, readItems } from '@directus/sdk'
import type { H3Event } from 'h3'
import type { ZodError } from 'zod'
import {
  type Actor,
  type ManageCollection,
  type ManageKind,
  type OwnedRow,
  type PortalRole,
  KIND_COLLECTION,
  KIND_PARTNER_LINK,
  buildActor,
  firstIssue,
  isAdminRole,
  isStaffRole,
} from '#shared/utils/manage'

// The /manage server side (docs/accounts.md). Every route starts with manageContext(event): the session (401 without
// one), the person's portal role and the partners they act for. A person's own list is read with their own token, so
// Directus applies their row rules too. A partner's items, single items and every write go through the Portal Server
// account (getDirectus()), only after the shared rules in shared/utils/manage.ts said yes: Directus's contributor rule
// doesn't let a contributor's token read colleagues' items, so the app's check is the one that counts there. Nothing here returns a token or another person's private data.

type Loose = any

export interface ManageContext {
  event: H3Event
  me: string
  /** Directus as this person (their own token). */
  user: ReturnType<typeof getUserDirectus>
  role: PortalRole | null
  actor: Actor
  staff: boolean
  admin: boolean
}

export async function manageContext(event: H3Event): Promise<ManageContext> {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const { me, directus } = await getUserClient(event)
  const membership = await getSessionMembership(event)
  // Trusted reads only: the session's membership and this person's partner links, read by the server account.
  const links = await serverRows<{ partner: number | null; status: string | null }>('partner_members', {
    fields: ['partner', 'status'],
    filter: { user: { _eq: me }, status: { _eq: 'active' } },
    limit: -1,
  })
  const actor = buildActor(me, membership as { role?: PortalRole | null; status?: string | null } | null, links)
  return {
    event,
    me,
    user: directus,
    role: actor.role,
    actor,
    staff: isStaffRole(actor.role),
    admin: isAdminRole(actor.role),
  }
}

export function requireStaff(ctx: ManageContext) {
  if (!ctx.staff) throw createError({ statusCode: 403, message: 'Only SO-TIER staff can do that.' })
}

export function requireAdmin(ctx: ManageContext) {
  if (!ctx.admin) throw createError({ statusCode: 403, message: 'Only SO-TIER admins can do that.' })
}

/** Per-person fixed-window limits, counted in the layer's rate-limit store (shared on Vercel). [max, seconds] */
export const MANAGE_RATE = {
  create: [20, 3600],
  edit: [120, 3600],
  upload: [40, 3600],
  review: [300, 3600],
  people: [60, 3600],
  join: [20, 3600],
  /** Partner integrations: add, change or remove a connection; and test or "sync now", which call another server. */
  integration: [30, 3600],
  integrationRun: [12, 3600],
} as const satisfies Record<string, readonly [number, number]>

export async function manageLimit(ctx: Pick<ManageContext, 'event' | 'me'>, name: keyof typeof MANAGE_RATE) {
  const [max, seconds] = MANAGE_RATE[name]
  await enforceRateLimit(ctx.event, `manage:${name}:${ctx.me}`, max, seconds)
}

/** Validation errors answer 400 with the first problem and the field it belongs to. */
export function badInput(error: ZodError): never {
  const { field, message } = firstIssue(error)
  throw createError({ statusCode: 400, data: { field }, message })
}

export function directusFailed(err: unknown, what: string): never {
  const { status, message } = directusError(err)
  if (status === 401) throw err
  if (status === 403) throw createError({ statusCode: 403, message: `You can’t ${what}.` })
  if (status === 503) throw err
  console.error(`[manage] ${what} failed:`, status, message)
  throw createError({ statusCode: 502, message: `We couldn’t ${what}. Please try again.` })
}

export async function serverRows<T>(collection: string, query: Record<string, unknown>): Promise<T[]> {
  return (await getDirectus().request(readItems(collection as Loose, query as Loose))) as T[]
}

export async function userRows<T>(
  ctx: ManageContext,
  collection: string,
  query: Record<string, unknown>,
): Promise<T[]> {
  return (await ctx.user.request(readItems(collection as Loose, query as Loose))) as T[]
}

// ── Item fields ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The fields a form edits, per kind (the validator's keys, minus status and partner). */
export const KIND_FIELDS: Record<ManageKind, string[]> = {
  event: [
    'title',
    'date',
    'time',
    'location',
    'description',
    'admission',
    'category',
    'link',
    'link_title',
    'registration_url',
    'contact',
    'contact_email',
    'image',
  ],
  business: [
    'company',
    'description',
    'website',
    'industry',
    'employees',
    'address',
    'address_two',
    'city',
    'state',
    'zip',
    'logo',
  ],
  podcast: ['title', 'summary', 'audio', 'embed_url', 'transcript', 'published_on', 'image'],
  promotion: ['title', 'kind', 'blurb', 'link_url', 'link_label', 'placement', 'starts_on', 'ends_on', 'image'],
  story: ['title', 'article', 'external_article', 'link', 'date_published', 'image'],
  opportunity: [
    'title',
    'type',
    'description',
    'incentives',
    'size',
    'address',
    'city',
    'state',
    'zip',
    'sponsor',
    'url',
  ],
}

/** When a row last changed (each collection keeps its own stamps). */
export const KIND_STAMPS: Record<ManageKind, string[]> = {
  event: ['date_updated', 'created_on'],
  business: ['date_updated', 'date_created'],
  podcast: ['date_updated', 'date_created'],
  promotion: ['date_updated', 'date_created'],
  story: ['created_on'],
  opportunity: ['date_updated', 'date_created'],
}

/** The slug field a new row gets (the Studio's wpslug interface doesn't run on API writes). */
export const KIND_SLUG_FIELD: Partial<Record<ManageKind, string>> = {
  event: 'url',
  story: 'url',
  podcast: 'slug',
  promotion: 'slug',
  business: 'slug',
}

export function partnerFields(kind: ManageKind): (string | Record<string, string[]>)[] {
  const link = KIND_PARTNER_LINK[kind]
  if (link === 'partner') return ['partner']
  if (link === 'partners') return [{ partners: ['partners_id'] }]
  return []
}

interface RawOwned {
  id: string | number
  status?: string | null
  submitted_by?: string | null
  partner?: number | string | null
  partners?: { partners_id?: number | string | null }[] | null
}

export function toOwned(row: RawOwned): OwnedRow & { status: string | null } {
  const partner = row.partner == null ? null : Number(row.partner)
  return {
    status: row.status ?? null,
    submitted_by: row.submitted_by ?? null,
    partner: Number.isInteger(partner) ? partner : null,
    partners: (row.partners ?? []).map((p) => Number(p.partners_id)).filter((p) => Number.isInteger(p)),
  }
}

/** The ownership facts and status of one row, read by the server account (before deciding a write). 404 if none. */
export async function readOwnedRow(kind: ManageKind, id: string | number) {
  const [row] = await serverRows<RawOwned>(KIND_COLLECTION[kind], {
    fields: ['id', 'status', 'submitted_by', ...partnerFields(kind)],
    filter: { id: { _eq: id } },
    limit: 1,
  })
  if (!row) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  return toOwned(row)
}

/** Route param → item id of the kind's key type, or 404. */
export function itemId(kind: ManageKind, raw: string | undefined): string | number {
  const intKeys: ManageKind[] = ['event', 'business', 'story']
  if (intKeys.includes(kind)) {
    if (!raw || !/^\d{1,10}$/.test(raw)) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
    return Number(raw)
  }
  if (!isUuid(raw)) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  return raw
}

export function kindParam(raw: string | undefined): ManageKind {
  if (!raw || !(Object.keys(KIND_COLLECTION) as string[]).includes(raw)) {
    throw createError({ statusCode: 404, message: 'Unknown kind.' })
  }
  return raw as ManageKind
}

// ── Review log (portal_reviews; members' and contributors' tokens can't read it) ─────────────────────────────────

export type ReviewLogAction = 'submitted' | 'approved' | 'returned' | 'unpublished' | 'archived'

export async function logReview(
  collection: ManageCollection | 'partners',
  item: string | number,
  action: ReviewLogAction,
  by: string,
  note?: string | null,
) {
  try {
    await getDirectus().request(
      createItem('portal_reviews', {
        target_collection: collection,
        target_item: String(item),
        action,
        note: note ?? null,
        by,
      } as Loose),
    )
  } catch (err) {
    // The item change already happened; a missing log row must not turn it into an error.
    console.error('[manage] review log not written:', collection, item, action, directusError(err).message ?? err)
  }
}

export interface ReviewEntry {
  action: ReviewLogAction
  note: string | null
  at: string | null
}

/** The review history of items (newest first), by item id. Never says who reviewed. */
export async function reviewHistory(
  collection: ManageCollection | 'partners',
  ids: (string | number)[],
): Promise<Map<string, ReviewEntry[]>> {
  const out = new Map<string, ReviewEntry[]>()
  if (!ids.length) return out
  const rows = await serverRows<{
    target_item: string
    action: ReviewLogAction
    note: string | null
    date_created: string | null
  }>('portal_reviews', {
    fields: ['target_item', 'action', 'note', 'date_created'],
    filter: { target_collection: { _eq: collection }, target_item: { _in: ids.map(String) } },
    sort: ['-date_created'],
    limit: 500,
  }).catch((err) => {
    console.warn('[manage] review history not read:', directusError(err).message ?? err)
    return []
  })
  for (const r of rows) {
    const list = out.get(r.target_item) ?? []
    list.push({ action: r.action, note: r.note, at: r.date_created })
    out.set(r.target_item, list)
  }
  return out
}

/** A short random suffix for slugs, so two "Open House" events don't collide on a unique field. */
export function slugFor(title: string): string {
  const base = slugify(title).slice(0, 80) || 'item'
  return `${base}-${Math.random().toString(36).slice(2, 7)}`
}

export function partnerParam(raw: string | undefined): number {
  if (!raw || !/^\d{1,9}$/.test(raw)) throw createError({ statusCode: 404, message: 'Unknown organization.' })
  return Number(raw)
}
