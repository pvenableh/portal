// GET /api/manage/join?t=<token>: what a partner invitation is for, and whether the signed-in email matches it.
export default defineEventHandler(async (event) => {
  const ctx = await manageContext(event)
  return previewJoin(ctx, getQuery(event).t)
})
