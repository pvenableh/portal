import { createHmac, timingSafeEqual } from 'node:crypto'
import { createItem, readItems, updateItem } from '@directus/sdk'
import { renderEmail } from '@hue-studios/st8-layers/st8-auth/server/utils/emails/shell'
import { linkInput, unlinkInput } from '#shared/utils/manage'
import type {
  PeopleAccount,
  PeopleLink,
  PeopleLinkResult,
  PeopleOrganization,
  PeopleResponse,
} from '#shared/types/manage'

// People (staff only): link an account to a partner, unlink it, invite someone who has no account yet.
//
// Linking creates or re-activates a partner_members row and raises the person's portal membership from `member` to
// `contributor` (never lowers a moderator or admin); unlinking sets the row to `removed` (never deletes) and lowers
// `contributor` back to `member` when no active link is left. Both run the layer's syncAccess at once, so the policies
// follow without waiting for the memberships Flow.
//
// An invite for an email with no account is a signed link (HMAC over email, partner, role, inviter and expiry, keyed by
// the session password) to /manage/join. The person registers or signs in with that email, opens the link, and the
// link is created then. Nothing is written to Directus before that. The Directus Studio's own invite (accept-invite
// page) also works; staff then link the account here.

type Loose = any

const JOIN_MS = 14 * 24 * 3600_000

interface JoinClaims {
  e: string
  p: number
  r: 'owner' | 'editor'
  b: string
  x: number
}

function joinKey() {
  const secret =
    (useRuntimeConfig().session as { password?: string } | undefined)?.password || process.env.NUXT_SESSION_PASSWORD
  if (!secret) throw createError({ statusCode: 500, message: 'NUXT_SESSION_PASSWORD is not configured.' })
  return secret
}

const joinMac = (payload: string) =>
  createHmac('sha256', joinKey()).update(`portal-partner-join:${payload}`).digest('base64url')

export function joinToken(claims: Omit<JoinClaims, 'x'>, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ ...claims, x: now + JOIN_MS })).toString('base64url')
  return `${payload}.${joinMac(payload)}`
}

export function readJoinToken(token: unknown, now = Date.now()): JoinClaims | null {
  if (typeof token !== 'string' || token.length > 1000) return null
  const [payload, sig, extra] = token.split('.')
  if (!payload || !sig || extra !== undefined) return null
  const want = Buffer.from(joinMac(payload))
  const got = Buffer.from(sig)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  try {
    const c = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as JoinClaims
    if (
      typeof c.e !== 'string' ||
      !Number.isInteger(c.p) ||
      !['owner', 'editor'].includes(c.r) ||
      typeof c.x !== 'number'
    )
      return null
    return c.x > now ? c : null
  } catch {
    return null
  }
}

async function portalMembershipRow(userId: string) {
  const [row] = (await getDirectus().request(
    readItems('memberships', {
      fields: ['id', 'role', 'status'],
      filter: { user: { _eq: userId }, app: { _eq: 'portal' } },
      limit: 1,
    }),
  )) as { id: string; role: string | null; status: string | null }[]
  return row ?? null
}

/** member → contributor (creating the portal membership first if needed). Staff roles and suspensions are left alone. */
async function raiseToContributor(userId: string) {
  let row = await portalMembershipRow(userId)
  if (!row) {
    await ensureAppAccess(userId, 'portal')
    row = await portalMembershipRow(userId)
  }
  if (row && row.role === 'member' && row.status === 'active') {
    await getDirectus().request(updateItem('memberships', row.id, { role: 'contributor' } as Loose))
  }
  await syncAccess(userId)
  forgetMembership(userId)
}

/** contributor → member when no active partner link is left. */
async function lowerIfUnlinked(userId: string) {
  const active = await serverRows<{ id: string }>('partner_members', {
    fields: ['id'],
    filter: { user: { _eq: userId }, status: { _eq: 'active' } },
    limit: 1,
  })
  if (active.length) return
  const row = await portalMembershipRow(userId)
  if (row?.role === 'contributor')
    await getDirectus().request(updateItem('memberships', row.id, { role: 'member' } as Loose))
  await syncAccess(userId)
  forgetMembership(userId)
}

/** Create or re-activate the partner_members row for (user, partner). */
async function upsertLink(userId: string, partner: number, role: 'owner' | 'editor', by: string) {
  const key = `${userId}:${partner}`
  const [existing] = await serverRows<{ id: string }>('partner_members', {
    fields: ['id'],
    filter: { unique_key: { _eq: key } },
    limit: 1,
  })
  if (existing) {
    await getDirectus().request(
      updateItem('partner_members', existing.id, { status: 'active', role, invited_by: by } as Loose),
    )
    return existing.id
  }
  const row = (await getDirectus().request(
    createItem(
      'partner_members',
      { unique_key: key, user: userId, partner, role, status: 'active', invited_by: by } as Loose,
      { fields: ['id'] } as Loose,
    ),
  )) as unknown as { id: string }
  return row.id
}

async function requirePartnerRow(id: number) {
  const [row] = await serverRows<{ id: number; partner: string }>('partners', {
    fields: ['id', 'partner'],
    filter: { id: { _eq: id } },
    limit: 1,
  })
  if (!row)
    throw createError({ statusCode: 400, data: { field: 'partner' }, message: 'Choose a partner from the list.' })
  return row
}

export async function listPeople(ctx: ManageContext): Promise<PeopleResponse> {
  requireStaff(ctx)
  const [rows, partners] = await Promise.all([
    serverRows<Loose>('partner_members', {
      fields: [
        'id',
        'role',
        'status',
        { user: ['id', 'first_name', 'last_name', 'email', 'avatar'] },
        { partner: ['id', 'partner', 'logo'] },
      ],
      filter: { status: { _in: ['active', 'pending'] } },
      sort: ['-date_created'],
      limit: 500,
    }),
    serverRows<{ id: number; partner: string; logo: string | null; status: string | null; slug: string | null }>(
      'partners',
      {
        fields: ['id', 'partner', 'logo', 'status', 'slug'],
        sort: ['partner'],
        limit: -1,
      },
    ),
  ])
  // Every portal membership (a few hundred at most): roles for the links, and the "Everyone" list, which is how staff
  // find people who signed up but aren't linked to a partner.
  const memberships = await serverRows<Loose>('memberships', {
    fields: [
      'role',
      'status',
      'joined_at',
      'date_created',
      { user: ['id', 'first_name', 'last_name', 'email', 'avatar'] },
    ],
    filter: { app: { _eq: 'portal' } },
    sort: ['-date_created'],
    limit: -1,
  })
  const roleOf = new Map(memberships.filter((m: Loose) => m.user).map((m: Loose) => [String(m.user.id), m.role]))
  const linksOf = new Map<string, PeopleAccount['partners']>()
  for (const r of rows as Loose[]) {
    if (!r.user || !r.partner) continue
    const list = linksOf.get(String(r.user.id)) ?? []
    list.push({
      id: Number(r.partner.id),
      name: r.partner.partner,
      logo: r.partner.logo ?? null,
      pending: r.status === 'pending',
    })
    linksOf.set(String(r.user.id), list)
  }
  const accounts = memberships
    .filter((m: Loose) => m.user)
    .map((m: Loose): PeopleAccount => ({
      user: {
        id: String(m.user.id),
        name: [m.user.first_name, m.user.last_name].filter(Boolean).join(' ') || 'Unnamed account',
        email: m.user.email ?? null,
        avatar: m.user.avatar ?? null,
      },
      portalRole: m.role ?? null,
      status: m.status ?? null,
      since: m.joined_at ?? m.date_created ?? null,
      partners: linksOf.get(String(m.user.id)) ?? [],
    }))
  return {
    accounts,
    links: rows
      .filter((r: Loose) => r.user && r.partner)
      .map((r: Loose): PeopleLink => ({
        id: r.id,
        user: {
          id: r.user.id,
          name: [r.user.first_name, r.user.last_name].filter(Boolean).join(' ') || 'Unnamed account',
          email: r.user.email ?? null,
          avatar: r.user.avatar ?? null,
        },
        partner: { id: Number(r.partner.id), name: r.partner.partner, logo: r.partner.logo ?? null },
        role: r.role,
        status: r.status,
        portalRole: roleOf.get(String(r.user.id)) ?? null,
      })),
    partners: partners.map((p): PeopleOrganization => ({
      id: Number(p.id),
      name: p.partner,
      logo: p.logo ?? null,
      status: (p.status as PeopleOrganization['status']) ?? null,
      slug: p.slug ?? null,
    })),
  }
}

export async function linkPerson(ctx: ManageContext, body: unknown): Promise<PeopleLinkResult> {
  requireStaff(ctx)
  await manageLimit(ctx, 'people')
  const parsed = linkInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const { email, partner, role } = parsed.data
  const partnerRow = await requirePartnerRow(partner)

  const user = await findUserByEmail(email)
  if (user) {
    try {
      await upsertLink(user.id, partner, role, ctx.me)
      await raiseToContributor(user.id)
    } catch (err) {
      directusFailed(err, 'link that account')
    }
    return { outcome: 'linked', emailed: false, joinUrl: null }
  }

  const { appUrl, appName } = useSt8Auth()
  const joinUrl = `${appUrl}/manage/join?t=${joinToken({ e: email, p: partner, r: role, b: ctx.me })}`
  const session = await getUserSession(ctx.event)
  const inviter = [session.user?.first_name, session.user?.last_name].filter(Boolean).join(' ') || 'SO-TIER staff'
  const mail = renderEmail({
    preheader: `Manage ${partnerRow.partner} on ${appName}.`,
    heading: `Manage ${partnerRow.partner} on ${appName}`,
    paragraphs: [
      'Hi there,',
      `${inviter} added you as one of the people who look after ${partnerRow.partner} on ${appName}. You’ll be able to edit its profile and services and share its events, stories and podcasts.`,
      `Open the link, then create a Southern Tier 8 account (or sign in) with this email address: ${email}. The link works for 14 days.`,
    ],
    cta: { label: `Manage ${partnerRow.partner}`, url: joinUrl },
    footnote: 'If you weren’t expecting this, you can ignore this email.',
  })
  const result = await sendEmail({
    to: email,
    subject: `Manage ${partnerRow.partner} on ${appName}`,
    html: mail.html,
    text: mail.text,
    emailName: 'partner-invite',
  })
  return { outcome: 'invited', emailed: result.sent, joinUrl }
}

export async function unlinkPerson(ctx: ManageContext, body: unknown) {
  requireStaff(ctx)
  await manageLimit(ctx, 'people')
  const parsed = unlinkInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const [row] = await serverRows<{ id: string; user: string }>('partner_members', {
    fields: ['id', 'user'],
    filter: { id: { _eq: parsed.data.id } },
    limit: 1,
  })
  if (!row) throw createError({ statusCode: 404, message: 'That link doesn’t exist.' })
  try {
    await getDirectus().request(updateItem('partner_members', row.id, { status: 'removed' } as Loose))
    await lowerIfUnlinked(String(row.user))
  } catch (err) {
    directusFailed(err, 'unlink that account')
  }
  return { ok: true }
}

/** What a join link is for, before the person accepts. Only for the account it was sent to. */
export async function previewJoin(ctx: ManageContext, token: unknown) {
  const claims = readJoinToken(token)
  if (!claims)
    throw createError({
      statusCode: 400,
      message: 'This link is invalid or has expired. Ask SO-TIER staff for a new one.',
    })
  const session = await getUserSession(ctx.event)
  const partner = await requirePartnerRow(claims.p)
  return {
    partner: partner.partner,
    role: claims.r,
    matches: (session.user?.email ?? '').toLowerCase() === claims.e,
    email: claims.e,
  }
}

export async function acceptJoin(ctx: ManageContext, token: unknown) {
  await manageLimit(ctx, 'join')
  const claims = readJoinToken(token)
  if (!claims)
    throw createError({
      statusCode: 400,
      message: 'This link is invalid or has expired. Ask SO-TIER staff for a new one.',
    })
  const session = await getUserSession(ctx.event)
  if ((session.user?.email ?? '').toLowerCase() !== claims.e) {
    throw createError({
      statusCode: 403,
      message: `This link is for ${claims.e}. Sign in with that email to accept it.`,
    })
  }
  await requirePartnerRow(claims.p)
  try {
    await upsertLink(ctx.me, claims.p, claims.r, isUuid(claims.b) ? claims.b : ctx.me)
    await raiseToContributor(ctx.me)
  } catch (err) {
    directusFailed(err, 'accept the invitation')
  }
  await getSessionMembership(ctx.event, { fresh: true })
  return { partner: claims.p }
}
