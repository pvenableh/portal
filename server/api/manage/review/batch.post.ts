import type { ReviewBatchResult } from '#shared/types/manage'

// POST /api/manage/review/batch { action: 'approve', items: [{ kind, id }] } (staff, at most 50): approves each item
// through the single-item review code with the moderator's own token, one portal_reviews row and one review-limit count
// per item. Answers per-item results, so a partial failure is shown, not hidden.
export default defineEventHandler(async (event): Promise<ReviewBatchResult> => {
  const ctx = await manageContext(event)
  return reviewBatch(ctx, await readBody(event).catch(() => null))
})
