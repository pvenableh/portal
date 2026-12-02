import type { ReviewQueueItem } from '#shared/types/manage'

// GET /api/manage/review?view=queue|live: items waiting for review (oldest first), or recent live portal submissions.
export default defineEventHandler(async (event): Promise<ReviewQueueItem[]> => {
  const ctx = await manageContext(event)
  return reviewQueue(ctx, getQuery(event).view === 'live' ? 'live' : 'queue')
})
