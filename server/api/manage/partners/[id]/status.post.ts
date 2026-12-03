// POST /api/manage/partners/<id>/status { status: published | draft | archived }: portal admins only, with their own
// token (Portal Admin policy). Logged in portal_reviews, so it shows in Activity.
export default defineEventHandler(async (event) => {
  const ctx = await manageContext(event)
  return setPartnerStatus(ctx, partnerParam(getRouterParam(event, 'id')), await readBody(event).catch(() => null))
})
