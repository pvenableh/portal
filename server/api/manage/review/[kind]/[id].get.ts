import type { ReviewDetail } from '#shared/types/manage'

// GET /api/manage/review/<kind>/<id>: one submission as staff see it, with who did what in its review history.
export default defineEventHandler(async (event): Promise<ReviewDetail> => {
  const ctx = await manageContext(event)
  const kind = kindParam(getRouterParam(event, 'kind'))
  return reviewDetail(ctx, kind, itemId(kind, getRouterParam(event, 'id')))
})
