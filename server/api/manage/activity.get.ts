import type { ActivityResponse } from '#shared/types/manage'

// GET /api/manage/activity?action=&kind=&person=&before= (portal admins): the workspace's activity, newest first, 50 at
// a time, with 30-day counts on the first page. See server/utils/manageActivity.ts.
export default defineEventHandler(async (event): Promise<ActivityResponse> => {
  const ctx = await manageContext(event)
  return readActivity(ctx, getQuery(event))
})
