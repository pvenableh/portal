import type { ManagePartnerProfile } from '#shared/types/manage'

// GET /api/manage/partners/<id>: the partner's editable profile and services, for its people.
export default defineEventHandler(async (event): Promise<ManagePartnerProfile> => {
  const ctx = await manageContext(event)
  return readPartnerProfile(ctx, partnerParam(getRouterParam(event, 'id')))
})
