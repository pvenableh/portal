// PATCH /api/manage/partners/<id>: save profile fields and services. Live at once; logged in portal_reviews.
export default defineEventHandler(async (event): Promise<{ changed: string[] }> => {
  const ctx = await manageContext(event)
  return updatePartnerProfile(ctx, partnerParam(getRouterParam(event, 'id')), await readBody(event).catch(() => null))
})
