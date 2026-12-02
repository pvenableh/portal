import type { ManageSaved } from '#shared/types/manage'

// PATCH /api/manage/items/<kind>/<id>: save the whole form with a target status (draft, in review, withdrawn).
export default defineEventHandler(async (event): Promise<ManageSaved> => {
  const ctx = await manageContext(event)
  const kind = kindParam(getRouterParam(event, 'kind'))
  return updateManageItem(ctx, kind, itemId(kind, getRouterParam(event, 'id')), await readBody(event).catch(() => null))
})
