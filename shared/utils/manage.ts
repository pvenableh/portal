/**
 * /manage rules shared by the forms (client) and the server routes: what can be submitted, who may edit what, which
 * status changes are allowed, and the input validators. Pure: no Nuxt, no Directus, so tests reach every rule.
 *
 * The design these rules follow is docs/directus/portal-schema.md §3–§4 and docs/accounts.md:
 * - Members' and contributors' own Directus tokens are read-only. Every write is the "Portal Server" account's, made by
 *   a route after `canEditRow` / `canCreate` said yes.
 * - Submitters move items between draft, in_review and retired (archived; events: deleted). Never to published.
 * - Only a moderator's own token publishes (`reviewTarget`).
 */
import { z } from 'zod'

// ── Kinds ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const MANAGE_KINDS = ['event', 'business', 'podcast', 'promotion', 'story', 'opportunity'] as const
export type ManageKind = (typeof MANAGE_KINDS)[number]

export type ManageCollection =
  'events' | 'businesses' | 'podcast_episodes' | 'promotions' | 'news' | 'development_opportunities'

export const KIND_COLLECTION: Record<ManageKind, ManageCollection> = {
  event: 'events',
  business: 'businesses',
  podcast: 'podcast_episodes',
  promotion: 'promotions',
  story: 'news',
  opportunity: 'development_opportunities',
}

export const COLLECTION_KIND = Object.fromEntries(Object.entries(KIND_COLLECTION).map(([k, c]) => [c, k])) as Record<
  ManageCollection,
  ManageKind
>

/** What a kind is called in the interface. */
export const KIND_LABEL: Record<ManageKind, { one: string; many: string; icon: string }> = {
  event: { one: 'Event', many: 'Events', icon: 'calendar' },
  business: { one: 'Business listing', many: 'Business listings', icon: 'store' },
  podcast: { one: 'Podcast episode', many: 'Podcasts', icon: 'mic' },
  promotion: { one: 'Featured spot', many: 'Featured spots', icon: 'sparkles' },
  story: { one: 'Story', many: 'Stories', icon: 'newspaper' },
  opportunity: { one: 'Development opportunity', many: 'Opportunities', icon: 'landmark' },
}

/** Anyone signed in may submit these on their own. */
export const MEMBER_KINDS: readonly ManageKind[] = ['event', 'business', 'podcast', 'promotion']
/** A partner's people may manage these for their partner. */
export const PARTNER_KINDS: readonly ManageKind[] = ['event', 'story', 'podcast', 'opportunity', 'promotion']

/** How a kind's rows point at a partner: one m2o field, the opportunities m2m junction, or not at all. */
export const KIND_PARTNER_LINK: Record<ManageKind, 'partner' | 'partners' | null> = {
  event: 'partner',
  business: null,
  podcast: 'partner',
  promotion: 'partner',
  story: 'partner',
  opportunity: 'partners',
}

/** The field that names a row in lists. */
export const KIND_TITLE_FIELD: Record<ManageKind, string> = {
  event: 'title',
  business: 'company',
  podcast: 'title',
  promotion: 'title',
  story: 'title',
  opportunity: 'title',
}

export function isManageKind(value: unknown): value is ManageKind {
  return typeof value === 'string' && (MANAGE_KINDS as readonly string[]).includes(value)
}

// ── Roles and ownership ─────────────────────────────────────────────────────────────────────────────────────────

export type PortalRole = 'member' | 'contributor' | 'moderator' | 'admin'

export interface Actor {
  id: string
  /** The portal membership role (active memberships only; null = none). */
  role: PortalRole | null
  /** Partner ids with an active `partner_members` row for this person. */
  partners: number[]
}

export const isStaffRole = (role: PortalRole | null | undefined) => role === 'moderator' || role === 'admin'
/** Admins are staff who also see all workspace activity (/manage/activity). Set in the Studio (`memberships`). */
export const isAdminRole = (role: PortalRole | null | undefined) => role === 'admin'

/**
 * The partners this person may act for. A `partner_members` row grants something only alongside a contributor (or
 * staff) membership: the Directus reads behind /manage come from the Portal Contributor policy, which a plain member
 * doesn't have, so a stray link on a member account grants nothing here either.
 */
export function partnerScope(actor: Actor): number[] {
  return actor.role === 'contributor' || isStaffRole(actor.role) ? [...new Set(actor.partners)] : []
}

export function canUsePartner(actor: Actor, partnerId: number | null | undefined): boolean {
  return typeof partnerId === 'number' && partnerScope(actor).includes(partnerId)
}

/** The ownership facts of a stored row (ids, not expanded relations). */
export interface OwnedRow {
  submitted_by?: string | null
  partner?: number | null
  /** Opportunities: the partners linked through development_opportunities_partners. */
  partners?: number[] | null
}

export function rowPartners(row: OwnedRow): number[] {
  return [...(typeof row.partner === 'number' ? [row.partner] : []), ...(row.partners ?? [])]
}

/** May this person edit this stored row? Their own submission, or a row of a partner they act for. */
export function canEditRow(actor: Actor, row: OwnedRow): boolean {
  if (row.submitted_by && row.submitted_by === actor.id) return true
  const scope = partnerScope(actor)
  return rowPartners(row).some((p) => scope.includes(p))
}

/** May this person create a `kind`, on their own (partnerId null) or for a partner? */
export function canCreate(actor: Actor, kind: ManageKind, partnerId: number | null): boolean {
  if (partnerId === null) return MEMBER_KINDS.includes(kind)
  return PARTNER_KINDS.includes(kind) && canUsePartner(actor, partnerId)
}

/**
 * The actor for a session, from trusted server reads: the portal membership (only an active one gives a role) and the
 * person's partner_members rows (only active ones count).
 */
export function buildActor(
  id: string,
  membership: { role?: PortalRole | null; status?: string | null } | null | undefined,
  links: { partner?: number | string | null; status?: string | null }[],
): Actor {
  const role = membership?.status === 'active' ? (membership.role ?? null) : null
  const partners = links
    .filter((l) => l.status === 'active')
    .map((l) => Number(l.partner))
    .filter((p) => Number.isInteger(p) && p > 0)
  return { id, role, partners: [...new Set(partners)] }
}

/**
 * The Directus filter for one partner's items of `kind`, or null when this person doesn't act for that partner (or the
 * kind has no partner). The server account runs it: Directus's contributor rule (`$FOLLOW`) doesn't let contributors
 * read colleagues' items with their own token, so the check is this one.
 */
export function partnerItemsFilter(actor: Actor, kind: ManageKind, partnerId: number): Record<string, unknown> | null {
  if (!canUsePartner(actor, partnerId)) return null
  const link = KIND_PARTNER_LINK[kind]
  if (link === 'partner') return { partner: { _eq: partnerId } }
  if (link === 'partners') return { partners: { _some: { partners_id: { _eq: partnerId } } } }
  return null
}

// ── Statuses ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ItemStatus = 'draft' | 'in_review' | 'published' | 'archived' | 'deleted'
export type SubmitterStatus = 'draft' | 'in_review' | 'archived' | 'deleted'

/** Events keep their own list: they retire as `deleted`, everything else as `archived`. */
export const retiredStatus = (kind: ManageKind): 'archived' | 'deleted' => (kind === 'event' ? 'deleted' : 'archived')

/** How many withdrawn items of one kind a /manage list carries (the newest). */
export const WITHDRAWN_LIST_LIMIT = 20

/**
 * The withdrawn items a /manage list shows, as a Directus filter (added to the list's own ownership filter): retired,
 * and withdrawn by a person in /manage. That leaves out rows nobody submitted through the portal (retired in the
 * Studio, or by an older import) and events a connection's sync withdrew, which are read-only and can't be reopened.
 */
export function withdrawnListFilter(kind: ManageKind): Record<string, unknown> {
  return {
    _and: [
      { status: { _eq: retiredStatus(kind) } },
      { submitted_by: { _nnull: true } },
      ...(kind === 'event' ? [{ source_integration: { _null: true } }] : []),
    ],
  }
}

/** The statuses a submitter (through the server account) may set on `kind`. Never published. */
export function submitterStatuses(kind: ManageKind): SubmitterStatus[] {
  return ['draft', 'in_review', retiredStatus(kind)]
}

/**
 * Whether a submitter may move an item from `from` (null = creating) to `to`. Creating starts as a draft or straight
 * in review. An edit of a live item must take it back to draft or review (the server account can't keep it published),
 * or retire it. A retired item can be reopened as a draft.
 */
export function canSubmitterMove(kind: ManageKind, from: ItemStatus | null, to: string): to is SubmitterStatus {
  if (!(submitterStatuses(kind) as string[]).includes(to)) return false
  if (from === null) return to === 'draft' || to === 'in_review'
  if (from === retiredStatus(kind) || from === 'archived' || from === 'deleted') return to === 'draft' || to === from
  return true
}

export const REVIEW_ACTIONS = ['approve', 'return', 'unpublish'] as const
export type ReviewAction = (typeof REVIEW_ACTIONS)[number]

/** The status a moderator's action leads to from `from`, or null when it doesn't apply. */
export function reviewTarget(action: ReviewAction, from: string): 'published' | 'draft' | null {
  if (action === 'approve') return from === 'in_review' ? 'published' : null
  if (action === 'return') return from === 'in_review' ? 'draft' : null
  return from === 'published' ? 'draft' : null
}

/** The `portal_reviews.action` a moderator's action is logged as. */
export const REVIEW_LOG_ACTION: Record<ReviewAction, 'approved' | 'returned' | 'unpublished'> = {
  approve: 'approved',
  return: 'returned',
  unpublish: 'unpublished',
}

export const STATUS_LABEL: Record<ItemStatus, string> = {
  draft: 'Draft',
  in_review: 'In review',
  published: 'Live',
  archived: 'Withdrawn',
  deleted: 'Withdrawn',
}

// ── Limits ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A featured spot's text, as Discover shows it (server/utils/promotions.ts cuts to these). The form takes no more, so
 * what a person writes is what the page shows.
 */
export const PROMOTION_LIMITS = { title: 120, blurb: 280, linkLabel: 40 } as const

export const MANAGE_LIMITS = {
  title: 200,
  short: 300,
  line: 120,
  url: 500,
  /** Rich text, as typed (before cleaning). */
  rich: 20_000,
  transcript: 100_000,
  note: 2_000,
  services: 8,
  phrases: 20,
  imageBytes: 8 * 1024 * 1024,
  /** Vercel functions accept ~4.5 MB bodies; bigger episodes use an embed link (docs/accounts.md). */
  audioBytes: 4 * 1024 * 1024,
} as const

// ── Field helpers ───────────────────────────────────────────────────────────────────────────────────────────────

const trimmed = (max: number) =>
  z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().max(max, `Keep it under ${max} characters.`))

/** Optional text: '' and null become null. */
const optText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((s) => (typeof s === 'string' ? s.trim() || null : s))
    .pipe(z.string().max(max, `Keep it under ${max} characters.`).nullable().optional())

const reqText = (max: number, what: string) => trimmed(max).pipe(z.string().min(1, `Add ${what}.`))

const httpUrl = (value: string) => {
  try {
    const u = new URL(value)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

const optUrl = optText(MANAGE_LIMITS.url).refine(
  (v) => v == null || httpUrl(v),
  'Use a full link starting with https://',
)

const optEmail = optText(MANAGE_LIMITS.line).refine(
  (v) => v == null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  'Use an email address like name@example.com',
)

const isoDate = /^\d{4}-\d{2}-\d{2}$/
const validDate = (v: string) => isoDate.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
const optDate = optText(10).refine((v) => v == null || validDate(v), 'Use a date like 2027-03-14.')

/**
 * A file field: the file's current id (kept as it is), an upload ticket from POST /api/manage/media (a new file), or
 * null (removed). The server resolves tickets; it never accepts a bare id that isn't already on the row.
 */
const fileRef = z.union([z.string().trim().max(400), z.null()]).optional()

const partnerId = z.number().int().positive().nullable().optional()

/** YouTube or Spotify links only: the podcast player embeds these two. */
export function isPodcastEmbedUrl(value: string): boolean {
  if (!httpUrl(value)) return false
  const host = new URL(value).hostname.replace(/^www\./, '').toLowerCase()
  return ['youtube.com', 'm.youtube.com', 'youtu.be', 'open.spotify.com', 'spotify.com'].includes(host)
}

// ── Validators, one per kind ────────────────────────────────────────────────────────────────────────────────────
// Field names are the Directus field names. `status` is the submitter's target status, checked by canSubmitterMove.

const base = {
  status: z.enum(['draft', 'in_review', 'archived', 'deleted']).default('draft'),
  partner: partnerId,
}

export const eventInput = z.object({
  ...base,
  title: reqText(MANAGE_LIMITS.title, 'a title'),
  date: z.string().refine(validDate, 'Pick the date.'),
  time: optText(8).refine((v) => v == null || /^\d{2}:\d{2}(:\d{2})?$/.test(v), 'Use a time like 18:30.'),
  location: optText(MANAGE_LIMITS.short),
  description: optText(MANAGE_LIMITS.rich),
  admission: optText(MANAGE_LIMITS.line),
  category: z.enum(['business', 'fun']).nullable().optional(),
  link: optUrl,
  link_title: optText(MANAGE_LIMITS.line),
  registration_url: optUrl,
  contact: optText(MANAGE_LIMITS.line),
  contact_email: optEmail,
  image: fileRef,
})

export const businessInput = z.object({
  ...base,
  company: reqText(MANAGE_LIMITS.title, 'the business name'),
  description: optText(MANAGE_LIMITS.rich),
  website: optUrl,
  industry: z.number().int().positive().nullable().optional(),
  employees: optText(40),
  address: optText(MANAGE_LIMITS.line),
  address_two: optText(MANAGE_LIMITS.line),
  city: optText(MANAGE_LIMITS.line),
  state: optText(40),
  zip: optText(12),
  logo: fileRef,
})

export const podcastInput = z
  .object({
    ...base,
    title: reqText(MANAGE_LIMITS.title, 'a title'),
    summary: optText(MANAGE_LIMITS.rich),
    audio: fileRef,
    embed_url: optUrl.refine((v) => v == null || isPodcastEmbedUrl(v), 'Use a YouTube or Spotify link.'),
    transcript: optText(MANAGE_LIMITS.transcript),
    published_on: optDate,
    image: fileRef,
  })
  .refine((v) => v.status !== 'in_review' || !!v.audio || !!v.embed_url, {
    message: 'Add an MP3 or a YouTube or Spotify link before sending it for review.',
    path: ['embed_url'],
  })

export const promotionInput = z
  .object({
    ...base,
    title: reqText(PROMOTION_LIMITS.title, 'a title'),
    kind: z.enum(['chamber', 'small_business', 'media_partner', 'other']).nullable().optional(),
    blurb: optText(PROMOTION_LIMITS.blurb),
    link_url: optUrl,
    link_label: optText(PROMOTION_LIMITS.linkLabel),
    placement: z.enum(['discover_featured', 'discover_spotlight']).nullable().optional(),
    starts_on: optDate,
    ends_on: optDate,
    image: fileRef,
  })
  .refine((v) => !v.starts_on || !v.ends_on || v.ends_on >= v.starts_on, {
    message: 'The end date is before the start date.',
    path: ['ends_on'],
  })

export const storyInput = z
  .object({
    ...base,
    title: reqText(MANAGE_LIMITS.title, 'a headline'),
    article: optText(MANAGE_LIMITS.rich),
    external_article: z.boolean().nullable().optional(),
    link: optUrl,
    date_published: optDate,
    image: fileRef,
  })
  .refine((v) => !v.external_article || !!v.link, { message: 'Add the link to the article.', path: ['link'] })

export const opportunityInput = z.object({
  ...base,
  title: reqText(MANAGE_LIMITS.title, 'a title'),
  type: z.enum(['Property for Sale', 'Business', 'Real Estate Development']).nullable().optional(),
  description: optText(MANAGE_LIMITS.rich),
  incentives: optText(MANAGE_LIMITS.rich),
  size: z.number().nonnegative().nullable().optional(),
  address: optText(MANAGE_LIMITS.line),
  city: optText(MANAGE_LIMITS.line),
  state: optText(40),
  zip: optText(12),
  sponsor: optText(MANAGE_LIMITS.line),
  url: optUrl,
})

export const KIND_INPUT = {
  event: eventInput,
  business: businessInput,
  podcast: podcastInput,
  promotion: promotionInput,
  story: storyInput,
  opportunity: opportunityInput,
} as const

export type KindInput = { [K in ManageKind]: z.output<(typeof KIND_INPUT)[K]> }

/** Fields that hold rich text (cleaned to a small HTML allowlist on the server). */
export const KIND_RICH_FIELDS: Record<ManageKind, string[]> = {
  event: ['description'],
  business: ['description'],
  podcast: ['summary', 'transcript'],
  promotion: [],
  story: ['article'],
  opportunity: ['description', 'incentives'],
}

/** Fields that hold a file, and what may go in them. */
export const KIND_FILE_FIELDS: Record<ManageKind, Record<string, 'image' | 'audio'>> = {
  event: { image: 'image' },
  business: { logo: 'image' },
  podcast: { image: 'image', audio: 'audio' },
  promotion: { image: 'image' },
  story: { image: 'image' },
  opportunity: {},
}

/** Kinds that must name a partner (stories and opportunities belong to an organization). */
export const KIND_NEEDS_PARTNER: readonly ManageKind[] = ['story', 'opportunity']

// ── Partner profile ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * What a partner's people may change on the partner row: exactly the fields the Portal Server policy may update
 * (portal-schema.md §4), minus `location` (a map point staff set). Edits go live at once, with a portal_reviews row.
 */
export const partnerProfileInput = z.object({
  partner: reqText(MANAGE_LIMITS.title, 'the organization name').optional(),
  description: optText(MANAGE_LIMITS.rich),
  email: optEmail,
  phone: optText(40),
  website: optUrl,
  address: optText(MANAGE_LIMITS.line),
  address_two: optText(MANAGE_LIMITS.line),
  city: optText(MANAGE_LIMITS.line),
  state: optText(40),
  zip: optText(12),
  logo: fileRef,
  search_phrases: z
    .array(trimmed(MANAGE_LIMITS.line).pipe(z.string().min(1)))
    .max(MANAGE_LIMITS.phrases, `Up to ${MANAGE_LIMITS.phrases} phrases.`)
    .nullable()
    .optional(),
  /** partner_categories ids (uuids), in display order. */
  services: z.array(z.uuid()).max(MANAGE_LIMITS.services, `Up to ${MANAGE_LIMITS.services} services.`).optional(),
})
export type PartnerProfileInput = z.output<typeof partnerProfileInput>

/** Partner statuses (the Directus dropdown). Only portal admins set them from /manage (Portal Admin policy). */
export const PARTNER_STATUSES = ['published', 'draft', 'archived'] as const
export type PartnerStatus = (typeof PARTNER_STATUSES)[number]
export const partnerStatusInput = z.object({ status: z.enum(PARTNER_STATUSES) })

export const PARTNER_PROFILE_FIELDS = [
  'partner',
  'description',
  'email',
  'phone',
  'website',
  'address',
  'address_two',
  'city',
  'state',
  'zip',
  'logo',
  'search_phrases',
] as const

/** The keys of `next` whose value differs from `current` (only keys present in `next`). */
export function changedKeys<T extends Record<string, unknown>>(current: Partial<T>, next: Partial<T>): (keyof T)[] {
  return (Object.keys(next) as (keyof T)[]).filter(
    (k) => next[k] !== undefined && JSON.stringify(next[k] ?? null) !== JSON.stringify(current[k] ?? null),
  )
}

// ── Review and people ───────────────────────────────────────────────────────────────────────────────────────────

export const reviewInput = z
  .object({
    action: z.enum(REVIEW_ACTIONS),
    note: optText(MANAGE_LIMITS.note),
  })
  .refine((v) => v.action !== 'return' || !!v.note, {
    message: 'Say what needs to change: the note goes back to the person who sent it.',
    path: ['note'],
  })

/** At most this many items in one batch approval (`POST /api/manage/review/batch`). */
export const REVIEW_BATCH_MAX = 50

/**
 * A batch approval: items waiting for review, approved one at a time through the single-item review code. Approve only;
 * a return needs a note per item, so it stays one at a time. Duplicates are dropped.
 */
export const reviewBatchInput = z.object({
  action: z.literal('approve'),
  items: z
    .array(
      z.object({
        kind: z.enum(MANAGE_KINDS),
        id: z.union([z.number().int().positive(), z.string().trim().min(1).max(64)]),
      }),
    )
    .min(1, 'Choose at least one item.')
    .max(REVIEW_BATCH_MAX, `Approve at most ${REVIEW_BATCH_MAX} items at a time.`)
    .transform((items) => {
      const seen = new Set<string>()
      return items.filter((i) => {
        const key = `${i.kind}:${i.id}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
    }),
})

/** The key of a queue item, for selections and batch results. */
export const reviewKey = (item: { kind: string; id: string | number }) => `${item.kind}:${item.id}`

export const linkInput = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Use an email address like name@example.com').max(MANAGE_LIMITS.line)),
  partner: z.number().int().positive(),
  role: z.enum(['owner', 'editor']).default('editor'),
})

export const unlinkInput = z.object({ id: z.uuid() })

/** The first message of a zod error, for a 400. */
export function firstIssue(error: z.ZodError): { field: string | null; message: string } {
  const issue = error.issues[0]
  return { field: issue?.path.length ? String(issue.path[0]) : null, message: issue?.message ?? 'Check the form.' }
}
