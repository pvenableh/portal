import { createItems, deleteItems, updateItem } from '@directus/sdk'
import {
  type PartnerStatus,
  PARTNER_PROFILE_FIELDS,
  canUsePartner,
  changedKeys,
  partnerProfileInput,
  partnerStatusInput,
} from '#shared/utils/manage'
import type { ManagePartnerMember, ManagePartnerProfile } from '#shared/types/manage'
import type { ReviewLogAction } from './manage'

// A partner's own profile (name, description, contacts, logo, search phrases) and its services (partners_services).
// Edits go live at once (portal-schema.md decision D2): the partner row stays published. Each saved change writes a
// portal_reviews row (target_collection `partners`) listing the fields, so staff can see what changed and when. Only
// the person's partners (canUsePartner); status, slug, sort, category and the old service fields stay staff-only.

type Loose = any

interface PartnerRow {
  id: number
  status: string | null
  slug: string | null
  partner: string
  description: string | null
  email: string | null
  phone: string | null
  website: string | null
  address: string | null
  address_two: string | null
  city: string | null
  state: string | null
  zip: string | null
  logo: string | null
  search_phrases: string[] | null
}

function requirePartner(ctx: ManageContext, id: number) {
  if (!canUsePartner(ctx.actor, id)) throw createError({ statusCode: 404, message: 'Unknown organization.' })
}

async function readPartner(id: number) {
  const [row] = await serverRows<PartnerRow>('partners', {
    fields: ['id', 'status', 'slug', ...PARTNER_PROFILE_FIELDS],
    filter: { id: { _eq: id } },
    limit: 1,
  })
  if (!row) throw createError({ statusCode: 404, message: 'Unknown organization.' })
  return row
}

async function readServices(id: number) {
  return serverRows<{ id: number; partner_categories_id: string; sort: number | null }>('partners_services', {
    fields: ['id', 'partner_categories_id', 'sort'],
    filter: { partners_id: { _eq: id } },
    sort: ['sort', 'id'],
    limit: -1,
  })
}

export async function readPartnerProfile(ctx: ManageContext, id: number): Promise<ManagePartnerProfile> {
  requirePartner(ctx, id)
  const [row, services, options, history, members] = await Promise.all([
    readPartner(id),
    readServices(id),
    serverRows<{ id: string; name: string }>('partner_categories', {
      fields: ['id', 'name'],
      filter: { status: { _eq: 'published' } },
      sort: ['sort', 'name'],
      limit: -1,
    }),
    reviewHistory('partners', [id]),
    readMembers(id, ctx.staff),
  ])
  return {
    id: row.id,
    status: row.status,
    slug: row.slug,
    values: {
      partner: row.partner,
      description: richTextForForm(row.description),
      email: row.email,
      phone: row.phone,
      website: row.website,
      address: row.address,
      address_two: row.address_two,
      city: row.city,
      state: row.state,
      zip: row.zip,
      logo: row.logo,
      search_phrases: row.search_phrases ?? [],
      services: services.map((s) => String(s.partner_categories_id)),
    },
    serviceOptions: options.map((o) => ({ id: String(o.id), name: String(o.name ?? '') })),
    history: (history.get(String(id)) ?? []).slice(0, 10),
    members,
  }
}

/**
 * The partner's people (active and pending links), for its own people to see who else looks after it. Names and roles
 * only; emails for staff, who link and unlink people on /manage/people.
 */
async function readMembers(id: number, staff: boolean): Promise<ManagePartnerMember[]> {
  const rows = await serverRows<Loose>('partner_members', {
    fields: ['id', 'role', 'status', { user: ['id', 'first_name', 'last_name', 'email', 'avatar'] }],
    filter: { partner: { _eq: id }, status: { _in: ['active', 'pending'] } },
    limit: -1,
  }).catch((err) => {
    console.warn('[manage] partner members not read:', directusError(err).message ?? err)
    return []
  })
  return rows
    .filter((r: Loose) => r.user)
    .map((r: Loose): ManagePartnerMember => ({
      id: String(r.id),
      name: [r.user.first_name, r.user.last_name].filter(Boolean).join(' ') || 'Unnamed account',
      email: staff ? (r.user.email ?? null) : null,
      avatar: r.user.avatar ?? null,
      role: r.role === 'owner' ? 'owner' : 'editor',
      pending: r.status === 'pending',
    }))
    .sort((a: ManagePartnerMember, b: ManagePartnerMember) =>
      a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'owner' ? -1 : 1,
    )
}

/** What to send Directus for the profile: only fields that changed. Exported for tests. */
export function profilePatch(current: Record<string, unknown>, next: Record<string, unknown>) {
  const keys = changedKeys(current, next).filter((k) =>
    (PARTNER_PROFILE_FIELDS as readonly string[]).includes(String(k)),
  )
  return Object.fromEntries(keys.map((k) => [k, next[k as string]]))
}

/** The service links to add and remove to go from `current` (junction rows) to `wanted` (category ids, in order). */
export function servicesDiff(
  current: { id: number; partner_categories_id: string; sort: number | null }[],
  wanted: string[],
) {
  const have = new Map(current.map((r) => [String(r.partner_categories_id), r]))
  const add = wanted.filter((c) => !have.has(c)).map((c) => ({ category: c, sort: wanted.indexOf(c) + 1 }))
  const remove = current.filter((r) => !wanted.includes(String(r.partner_categories_id))).map((r) => r.id)
  return { add, remove }
}

export async function updatePartnerProfile(ctx: ManageContext, id: number, body: unknown) {
  requirePartner(ctx, id)
  await manageLimit(ctx, 'edit')
  const parsed = partnerProfileInput.safeParse(body)
  if (!parsed.success) badInput(parsed.error)
  const input = parsed.data
  const row = await readPartner(id)

  const next: Record<string, unknown> = {}
  for (const f of PARTNER_PROFILE_FIELDS) if (input[f] !== undefined) next[f] = input[f]
  if (next.description !== undefined) next.description = cleanRichText(next.description as string | null)
  if (next.logo !== undefined) next.logo = resolveFileField(next.logo as string | null, row.logo, ctx.me, 'image')
  if (next.search_phrases === null) next.search_phrases = []
  const patch = profilePatch({ ...row, search_phrases: row.search_phrases ?? [] }, next)

  const services = input.services ? await readServices(id) : []
  const diff = input.services ? servicesDiff(services, [...new Set(input.services)]) : { add: [], remove: [] }

  const changed = [...Object.keys(patch), ...(diff.add.length || diff.remove.length ? ['services'] : [])]
  if (!changed.length) return { changed }

  try {
    if (Object.keys(patch).length)
      await getDirectus().request(updateItem('partners', id, patch as Loose, { fields: ['id'] } as Loose))
    if (diff.add.length) {
      await getDirectus().request(
        createItems(
          'partners_services',
          diff.add.map((a) => ({
            unique_key: `${id}:${a.category}`,
            partners_id: id,
            partner_categories_id: a.category,
            sort: a.sort,
          })) as Loose,
        ),
      )
    }
    if (diff.remove.length) await getDirectus().request(deleteItems('partners_services', diff.remove as Loose))
  } catch (err) {
    directusFailed(err, 'save the profile')
  }
  await logReview('partners', id, 'submitted', ctx.me, `Profile edited (live): ${changed.join(', ')}`)
  return { changed }
}

/** How a status change shows in the review trail (and so in Activity). */
export const STATUS_LOG_ACTION: Record<PartnerStatus, ReviewLogAction> = {
  published: 'approved',
  draft: 'unpublished',
  archived: 'archived',
}

/**
 * Publish, unpublish (back to draft) or archive any partner. Portal admins only, and made with the admin's own token:
 * Directus checks it too (Portal Admin policy: `partners` status only, to one of the three values), so the server
 * account still can't change a partner's status. Logged in portal_reviews, so it shows in Activity.
 */
export async function setPartnerStatus(ctx: ManageContext, id: number, body: unknown) {
  requireAdmin(ctx)
  await manageLimit(ctx, 'review')
  const parsed = partnerStatusInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const { status } = parsed.data
  const row = await readPartner(id)
  if (row.status === status) return { id, status, changed: false }
  try {
    await ctx.user.request(updateItem('partners', id, { status } as Loose, { fields: ['id'] } as Loose))
  } catch (err) {
    directusFailed(err, 'change that organization’s status')
  }
  await logReview('partners', id, STATUS_LOG_ACTION[status], ctx.me, `Status: ${row.status ?? 'none'} → ${status}`)
  return { id, status, changed: true }
}
