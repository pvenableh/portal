import { createItem, updateItem } from '@directus/sdk'
import {
  type ManageKind,
  type SubmitterStatus,
  KIND_COLLECTION,
  KIND_FILE_FIELDS,
  KIND_INPUT,
  KIND_NEEDS_PARTNER,
  KIND_PARTNER_LINK,
  KIND_RICH_FIELDS,
  KIND_TITLE_FIELD,
  canCreate,
  canEditRow,
  canSubmitterMove,
  canUsePartner,
  partnerItemsFilter,
  retiredStatus,
  WITHDRAWN_LIST_LIMIT,
  withdrawnListFilter,
} from '#shared/utils/manage'
import type { ManageItem, ManageListItem } from '#shared/types/manage'
import { importFields, importSources, importable, refuseImported } from './integrations/imported'

// Create, edit, read and list submissions (events, business listings, podcast episodes, featured spots, stories,
// development opportunities). The rules are in shared/utils/manage.ts; this file applies them in order: session →
// limit → validate → ownership → status move → clean (rich text, files) → write as Portal Server → review log.

type Loose = any

/** Validated form values → the Directus payload: rich text cleaned, files resolved from tickets. */
function buildPayload(
  ctx: ManageContext,
  kind: ManageKind,
  data: Record<string, unknown>,
  current: Record<string, unknown> | null,
) {
  const out: Record<string, unknown> = {}
  for (const field of KIND_FIELDS[kind]) {
    let value = data[field]
    if (value === undefined) continue
    if (KIND_RICH_FIELDS[kind].includes(field)) value = cleanRichText(value as string | null)
    const fileKind = KIND_FILE_FIELDS[kind][field]
    if (fileKind) value = resolveFileField(value as string | null, current?.[field] as string | null, ctx.me, fileKind)
    if (value !== undefined) out[field] = value
  }
  return out
}

function parse(kind: ManageKind, body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw createError({ statusCode: 400, message: 'Expected a JSON object.' })
  const parsed = KIND_INPUT[kind].safeParse(body)
  if (!parsed.success) badInput(parsed.error)
  return parsed.data as Record<string, unknown> & { status: string; partner?: number | null }
}

export async function createManageItem(ctx: ManageContext, kind: ManageKind, body: unknown) {
  await manageLimit(ctx, 'create')
  const data = parse(kind, body)
  const partner = data.partner ?? null
  if (partner === null && KIND_NEEDS_PARTNER.includes(kind)) {
    throw createError({
      statusCode: 400,
      data: { field: 'partner' },
      message: 'Choose the organization this belongs to.',
    })
  }
  if (!canCreate(ctx.actor, kind, partner)) throw createError({ statusCode: 403, message: 'You can’t add that here.' })
  if (!canSubmitterMove(kind, null, data.status)) {
    throw createError({
      statusCode: 400,
      data: { field: 'status' },
      message: 'Save it as a draft or send it for review.',
    })
  }

  const payload: Record<string, unknown> = {
    ...buildPayload(ctx, kind, data, null),
    status: data.status,
    submitted_by: ctx.me,
  }
  const link = KIND_PARTNER_LINK[kind]
  if (link === 'partner') payload.partner = partner
  if (link === 'partners' && partner !== null) payload.partners = [{ partners_id: partner }]
  const slugField = KIND_SLUG_FIELD[kind]
  if (slugField) payload[slugField] = slugFor(String(payload[KIND_TITLE_FIELD[kind]] ?? kind))

  let id: string | number
  try {
    const row = (await getDirectus().request(
      createItem(KIND_COLLECTION[kind] as Loose, payload as Loose, { fields: ['id'] } as Loose),
    )) as { id: string | number }
    id = row.id
  } catch (err) {
    directusFailed(err, 'save that')
  }
  if (data.status === 'in_review') await logReview(KIND_COLLECTION[kind], id, 'submitted', ctx.me)
  return { id, status: data.status as SubmitterStatus }
}

export async function updateManageItem(ctx: ManageContext, kind: ManageKind, id: string | number, body: unknown) {
  await manageLimit(ctx, 'edit')
  const row = await readOwnedRow(kind, id)
  // Someone else's item answers like a missing one: no hint that it exists.
  if (!canEditRow(ctx.actor, row)) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  // Imported events are the sync's to change, whatever is asked (integrations/imported.ts).
  await refuseImported(kind, id)
  const data = parse(kind, body)
  const from = (row.status ?? 'draft') as Parameters<typeof canSubmitterMove>[1]
  if (!canSubmitterMove(kind, from, data.status)) {
    throw createError({
      statusCode: 400,
      data: { field: 'status' },
      message: 'That status change isn’t possible here.',
    })
  }

  const fileFields = Object.keys(KIND_FILE_FIELDS[kind])
  const current = fileFields.length
    ? ((
        await serverRows<Record<string, unknown>>(KIND_COLLECTION[kind], {
          fields: fileFields,
          filter: { id: { _eq: id } },
          limit: 1,
        })
      )[0] ?? {})
    : {}
  const payload: Record<string, unknown> = { ...buildPayload(ctx, kind, data, current), status: data.status }

  // A partner can be changed on a single-partner kind, only to one this person acts for (or cleared on their own
  // submission when the kind allows none). Opportunities keep the partner they were created with.
  if (KIND_PARTNER_LINK[kind] === 'partner' && data.partner !== undefined && data.partner !== row.partner) {
    const next = data.partner ?? null
    const ok =
      next === null ? row.submitted_by === ctx.me && !KIND_NEEDS_PARTNER.includes(kind) : canUsePartner(ctx.actor, next)
    if (!ok)
      throw createError({
        statusCode: 403,
        data: { field: 'partner' },
        message: 'You can’t move this to that organization.',
      })
    payload.partner = next
  }

  try {
    await getDirectus().request(
      updateItem(KIND_COLLECTION[kind] as Loose, id as Loose, payload as Loose, { fields: ['id'] } as Loose),
    )
  } catch (err) {
    directusFailed(err, 'save that')
  }
  if (data.status === 'in_review' && from !== 'in_review')
    await logReview(KIND_COLLECTION[kind], id, 'submitted', ctx.me)
  if (data.status === retiredStatus(kind) && from !== data.status)
    await logReview(KIND_COLLECTION[kind], id, 'archived', ctx.me, 'Withdrawn by the submitter.')
  return { id, status: data.status as SubmitterStatus }
}

function titleOf(kind: ManageKind, row: Record<string, unknown>) {
  return String(row[KIND_TITLE_FIELD[kind]] ?? '').trim() || 'Untitled'
}

function stampOf(kind: ManageKind, row: Record<string, unknown>): string | null {
  for (const f of KIND_STAMPS[kind]) if (typeof row[f] === 'string') return row[f] as string
  return null
}

/** One item for its edit form: read by the server account, shown only if the edit rule allows it. */
export async function readManageItem(ctx: ManageContext, kind: ManageKind, id: string | number): Promise<ManageItem> {
  const fields = [
    'id',
    'status',
    'submitted_by',
    ...KIND_FIELDS[kind],
    ...KIND_STAMPS[kind],
    ...partnerFields(kind),
    ...(importable(kind) ? ['source_integration'] : []),
  ]
  // Read by the server account, then the edit rule decides: own submission, or an item of a partner this person acts
  // for (whoever submitted it). Anything else answers like a missing item.
  let row: Record<string, unknown> | undefined
  try {
    ;[row] = await serverRows<Record<string, unknown>>(KIND_COLLECTION[kind], {
      fields,
      filter: { id: { _eq: id } },
      limit: 1,
    })
  } catch (err) {
    directusFailed(err, 'open that')
  }
  if (!row) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  const owned = toOwned(row as Loose)
  if (!canEditRow(ctx.actor, owned)) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })

  const values: Record<string, unknown> = {}
  for (const f of KIND_FIELDS[kind]) {
    values[f] = KIND_RICH_FIELDS[kind].includes(f) ? richTextForForm(row[f] as string | null) : (row[f] ?? null)
  }
  const [reviews, sources] = await Promise.all([
    reviewHistory(KIND_COLLECTION[kind], [id]),
    importSources([row.source_integration as string | null]),
  ])
  const history = reviews.get(String(id)) ?? []
  return {
    kind,
    id: row.id as string | number,
    status: (row.status ?? 'draft') as ManageItem['status'],
    partner: owned.partner ?? owned.partners?.[0] ?? null,
    mine: owned.submitted_by === ctx.me,
    values,
    title: titleOf(kind, row),
    updatedAt: stampOf(kind, row),
    history,
    ...importFields(row.source_integration, sources),
  }
}

/**
 * A list for /manage: the person's own submissions (partner null, their own token), or one partner's items (they must
 * act for it; read by the server account, every submitter). Return notes come from portal_reviews (server account).
 */
export async function listManageItems(
  ctx: ManageContext,
  kinds: ManageKind[],
  partner: number | null,
): Promise<ManageListItem[]> {
  if (partner !== null && !canUsePartner(ctx.actor, partner))
    throw createError({ statusCode: 404, message: 'Unknown organization.' })
  const lists = await Promise.all(
    kinds.map(async (kind) => {
      // A partner's items: the server account, with the filter only a person acting for that partner gets.
      // One's own items: their own token (Directus's submitted_by rule).
      const scoped = partner === null ? null : partnerItemsFilter(ctx.actor, kind, partner)
      if (partner !== null && !scoped) return []
      const filter = scoped ?? { submitted_by: { _eq: ctx.me } }
      const read = <T>(query: Record<string, unknown>) =>
        scoped ? serverRows<T>(KIND_COLLECTION[kind], query) : userRows<T>(ctx, KIND_COLLECTION[kind], query)
      const fields = [
        'id',
        'status',
        'submitted_by',
        KIND_TITLE_FIELD[kind],
        ...KIND_STAMPS[kind],
        ...(kind === 'event' ? ['date'] : []),
        ...partnerFields(kind),
        ...(importable(kind) ? ['source_integration'] : []),
      ]
      const sort = [kind === 'event' ? '-date' : '-id']
      const failed = (err: unknown) => {
        // A missing permission on one collection shouldn't empty the whole page.
        console.warn(`[manage] list ${kind} failed:`, directusError(err).status, directusError(err).message)
        return [] as Record<string, unknown>[]
      }
      // Two reads: everything current, and the newest few withdrawn in /manage (so "Reopen as a draft" stays in reach
      // without an organization's list filling with events a sync or the Studio retired).
      const [current, withdrawn] = await Promise.all([
        read<Record<string, unknown>>({
          fields,
          filter: { _and: [filter, { status: { _neq: retiredStatus(kind) } }] },
          sort,
          limit: 100,
        }).catch(failed),
        read<Record<string, unknown>>({
          fields,
          filter: { _and: [filter, withdrawnListFilter(kind)] },
          sort,
          limit: WITHDRAWN_LIST_LIMIT,
        }).catch(failed),
      ])
      const rows = [...current, ...withdrawn]
      // Belt and braces: whatever came back must pass the edit rule.
      const visible = rows.filter((r) => canEditRow(ctx.actor, toOwned(r as Loose)))
      const [history, sources] = await Promise.all([
        reviewHistory(
          KIND_COLLECTION[kind],
          visible.map((r) => r.id as string | number),
        ),
        importSources(visible.map((r) => r.source_integration as string | null)),
      ])
      return visible.map((r): ManageListItem => {
        const owned = toOwned(r as Loose)
        const last = history.get(String(r.id))?.[0] ?? null
        return {
          kind,
          id: r.id as string | number,
          title: titleOf(kind, r),
          status: (r.status ?? 'draft') as ManageListItem['status'],
          updatedAt: stampOf(kind, r),
          date: kind === 'event' ? ((r.date as string) ?? null) : null,
          partner: owned.partner ?? owned.partners?.[0] ?? null,
          mine: owned.submitted_by === ctx.me,
          returnNote: last?.action === 'returned' && r.status === 'draft' ? last.note : null,
          ...importFields(r.source_integration, sources),
        }
      })
    }),
  )
  return lists.flat().sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
}
