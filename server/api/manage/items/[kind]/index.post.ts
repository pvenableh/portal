import type { ManageSaved } from '#shared/types/manage'

// POST /api/manage/items/<kind>: a new submission, saved as a draft or sent for review.
export default defineEventHandler(async (event): Promise<ManageSaved> => {
  const ctx = await manageContext(event)
  const kind = kindParam(getRouterParam(event, 'kind'))
  return createManageItem(ctx, kind, await readBody(event).catch(() => null))
})
