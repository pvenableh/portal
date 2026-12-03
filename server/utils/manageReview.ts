import { readUsers, updateItem } from '@directus/sdk'
import {
  type ManageKind,
  KIND_COLLECTION,
  KIND_RICH_FIELDS,
  KIND_TITLE_FIELD,
  MANAGE_KINDS,
  REVIEW_LOG_ACTION,
  reviewBatchInput,
  reviewInput,
  reviewTarget,
} from '#shared/utils/manage'
import type { ReviewBatchItemResult, ReviewBatchResult, ReviewDetail, ReviewQueueItem } from '#shared/types/manage'
import { importSources, importable } from './integrations/imported'

// The review queue (moderators and admins). Reads and the status change use the moderator's own token: the Portal
// Moderator policy reads every submission and may update `status` only, and only it (or a Studio admin) can publish.
// The server account then writes the portal_reviews row, which carries a return note back to the submitter.

type Loose = any

export async function manageUserNames(ids: string[]) {
  const list = [...new Set(ids.filter(isUuid))]
  if (!list.length) return new Map<string, { id: string; name: string; email: string | null; avatar: string | null }>()
  const users = (await getDirectus().request(
    readUsers({
      fields: ['id', 'first_name', 'last_name', 'email', 'avatar'],
      filter: { id: { _in: list } },
      limit: -1,
    }),
  )) as Loose[]
  return new Map(
    users.map((u) => [
      String(u.id),
      {
        id: String(u.id),
        name: [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Unnamed account',
        email: u.email ?? null,
        avatar: u.avatar ? String(u.avatar) : null,
      },
    ]),
  )
}

async function partnerNames(ids: number[]) {
  const list = [...new Set(ids.filter((i) => Number.isInteger(i)))]
  if (!list.length) return new Map<number, string>()
  const rows = await serverRows<{ id: number; partner: string }>('partners', {
    fields: ['id', 'partner'],
    filter: { id: { _in: list } },
    limit: -1,
  })
  return new Map(rows.map((r) => [Number(r.id), r.partner]))
}

export async function reviewQueue(ctx: ManageContext, view: 'queue' | 'live'): Promise<ReviewQueueItem[]> {
  requireStaff(ctx)
  const raw = await Promise.all(
    MANAGE_KINDS.map(async (kind) => {
      const filter =
        view === 'queue'
          ? { status: { _eq: 'in_review' } }
          : { _and: [{ status: { _eq: 'published' } }, { submitted_by: { _nnull: true } }] }
      const rows = await userRows<Record<string, unknown>>(ctx, KIND_COLLECTION[kind], {
        fields: [
          'id',
          'status',
          'submitted_by',
          KIND_TITLE_FIELD[kind],
          ...KIND_STAMPS[kind],
          ...partnerFields(kind),
          ...(importable(kind) ? ['source_integration'] : []),
        ],
        filter,
        sort: ['-id'],
        limit: view === 'queue' ? 200 : 50,
      }).catch((err) => {
        console.warn(`[manage] review list ${kind} failed:`, directusError(err).status, directusError(err).message)
        return []
      })
      return rows.map((r) => ({ kind, row: r, owned: toOwned(r as Loose) }))
    }),
  )
  const all = raw.flat()
  const sourceOf = (row: Record<string, unknown>) =>
    typeof row.source_integration === 'string' && row.source_integration ? row.source_integration : null
  const [users, partners, sources] = await Promise.all([
    manageUserNames(all.map((a) => a.owned.submitted_by ?? '')),
    partnerNames(all.flatMap((a) => (a.owned.partner ? [a.owned.partner] : (a.owned.partners ?? [])))),
    importSources(all.map((a) => sourceOf(a.row))),
  ])
  return all
    .map(({ kind, row, owned }): ReviewQueueItem => {
      const pid = owned.partner ?? owned.partners?.[0] ?? null
      return {
        kind,
        id: row.id as string | number,
        title: String(row[KIND_TITLE_FIELD[kind]] ?? '').trim() || 'Untitled',
        status: row.status as ReviewQueueItem['status'],
        updatedAt: KIND_STAMPS[kind].map((f) => row[f]).find((v): v is string => typeof v === 'string') ?? null,
        submitter: owned.submitted_by ? (users.get(owned.submitted_by) ?? null) : null,
        partner: pid ? { id: pid, name: partners.get(pid) ?? `Partner ${pid}` } : null,
        source: sourceOf(row),
        importedFrom: sourceOf(row) ? (sources.get(sourceOf(row)!) ?? null) : null,
      }
    })
    .sort((a, b) => String(a.updatedAt ?? '').localeCompare(String(b.updatedAt ?? '')) * (view === 'queue' ? 1 : -1))
}

export async function reviewDetail(ctx: ManageContext, kind: ManageKind, id: string | number): Promise<ReviewDetail> {
  requireStaff(ctx)
  const [row] = await userRows<Record<string, unknown>>(ctx, KIND_COLLECTION[kind], {
    fields: ['id', 'status', 'submitted_by', ...KIND_FIELDS[kind], ...KIND_STAMPS[kind], ...partnerFields(kind)],
    filter: { id: { _eq: id } },
    limit: 1,
  }).catch((err) => directusFailed(err, 'open that'))
  if (!row) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  const owned = toOwned(row as Loose)
  const pid = owned.partner ?? owned.partners?.[0] ?? null
  const historyRows = await serverRows<{
    action: ReviewDetail['history'][number]['action']
    note: string | null
    date_created: string | null
    by: string | null
  }>('portal_reviews', {
    fields: ['action', 'note', 'date_created', 'by'],
    filter: { target_collection: { _eq: KIND_COLLECTION[kind] }, target_item: { _eq: String(id) } },
    sort: ['-date_created'],
    limit: 50,
  })
  const [users, partners] = await Promise.all([
    manageUserNames([owned.submitted_by ?? '', ...historyRows.map((h) => h.by ?? '')]),
    partnerNames(pid ? [pid] : []),
  ])
  const values: Record<string, unknown> = {}
  for (const f of KIND_FIELDS[kind]) values[f] = row[f] ?? null
  // Rich text is shown as text to staff too: cleaned HTML, rendered by the page as text, never v-html.
  for (const f of KIND_RICH_FIELDS[kind]) values[f] = richTextForForm(row[f] as string | null)
  return {
    kind,
    id: row.id as string | number,
    title: String(row[KIND_TITLE_FIELD[kind]] ?? '').trim() || 'Untitled',
    status: row.status as ReviewDetail['status'],
    updatedAt: KIND_STAMPS[kind].map((f) => row[f]).find((v): v is string => typeof v === 'string') ?? null,
    submitter: owned.submitted_by ? (users.get(owned.submitted_by) ?? null) : null,
    partner: pid ? { id: pid, name: partners.get(pid) ?? `Partner ${pid}` } : null,
    values,
    history: historyRows.map((h) => ({
      action: h.action,
      note: h.note,
      at: h.date_created,
      by: h.by ? (users.get(h.by)?.name ?? null) : null,
    })),
  }
}

export async function reviewAct(ctx: ManageContext, kind: ManageKind, id: string | number, body: unknown) {
  requireStaff(ctx)
  await manageLimit(ctx, 'review')
  const parsed = reviewInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const { action, note } = parsed.data
  const [row] = await userRows<{ id: string | number; status: string }>(ctx, KIND_COLLECTION[kind], {
    fields: ['id', 'status'],
    filter: { id: { _eq: id } },
    limit: 1,
  }).catch((err) => directusFailed(err, 'open that'))
  if (!row) throw createError({ statusCode: 404, message: 'That item doesn’t exist.' })
  const target = reviewTarget(action, row.status)
  if (!target) throw createError({ statusCode: 409, message: 'Someone already changed this item. Reload the queue.' })
  try {
    await ctx.user.request(
      updateItem(KIND_COLLECTION[kind] as Loose, id as Loose, { status: target } as Loose, { fields: ['id'] } as Loose),
    )
  } catch (err) {
    directusFailed(err, 'change that item')
  }
  await logReview(KIND_COLLECTION[kind], id, REVIEW_LOG_ACTION[action], ctx.me, note ?? null)
  return { id, status: target }
}

/** Codes after which the rest of a batch isn't tried: the session ended, the review limit ran out, Directus is down. */
const BATCH_STOP = new Set([401, 429, 503])

/**
 * Approve several queue items. Each one goes through reviewAct, as if approved on its own page: the moderator's own
 * token sets the status, portal_reviews gets one row per item, and each item counts against the review rate limit.
 * Items run one after another; one that fails doesn't stop the others (unless the session or the limit ran out), and
 * the result says which worked and why the rest didn't.
 */
export async function reviewBatch(
  ctx: ManageContext,
  body: unknown,
  act: typeof reviewAct = reviewAct,
): Promise<ReviewBatchResult> {
  requireStaff(ctx)
  const parsed = reviewBatchInput.safeParse(body ?? {})
  if (!parsed.success) badInput(parsed.error)
  const results: ReviewBatchItemResult[] = []
  let stop: { code: number; message: string } | null = null
  for (const { kind, id: raw } of parsed.data.items) {
    if (stop) {
      results.push({ kind, id: raw, ok: false, status: null, ...stop })
      continue
    }
    try {
      const id = itemId(kind, String(raw))
      await act(ctx, kind, id, { action: 'approve' })
      results.push({ kind, id, ok: true, status: 'published', code: null, message: null })
    } catch (err) {
      const e = err as { statusCode?: number; status?: number; message?: string }
      const code = Number(e.statusCode ?? e.status) || 500
      const message =
        code === 429
          ? 'Over the hourly review limit. Try the rest later.'
          : code === 401
            ? 'Your session ended. Sign in again to approve the rest.'
            : code >= 500
              ? 'We couldn’t approve this one. Please try again.'
              : e.message || 'We couldn’t approve this one.'
      results.push({ kind, id: raw, ok: false, status: null, code, message })
      if (BATCH_STOP.has(code)) stop = { code, message }
    }
  }
  const approved = results.filter((r) => r.ok).length
  // Nothing done and the session is gone: answer 401 so the page signs the person in again.
  if (!approved && results[0]?.code === 401) throw createError({ statusCode: 401, message: results[0].message! })
  return { approved, failed: results.length - approved, results }
}
