import type { ManageItem } from '#shared/types/manage'

// GET /api/manage/items/<kind>/<id>: one item for its edit form, with its review history (return notes).
export default defineEventHandler(async (event): Promise<ManageItem> => {
  const ctx = await manageContext(event)
  const kind = kindParam(getRouterParam(event, 'kind'))
  return readManageItem(ctx, kind, itemId(kind, getRouterParam(event, 'id')))
})
