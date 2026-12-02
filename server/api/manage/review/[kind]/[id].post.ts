// POST /api/manage/review/<kind>/<id> { action: approve | return | unpublish, note }: the moderator's decision, made
// with their own token; a return needs a note, which goes back to the submitter.
export default defineEventHandler(async (event) => {
  const ctx = await manageContext(event)
  const kind = kindParam(getRouterParam(event, 'kind'))
  return reviewAct(ctx, kind, itemId(kind, getRouterParam(event, 'id')), await readBody(event).catch(() => null))
})
