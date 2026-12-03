import type { ManageIntegration } from '#shared/types/integrations'
import { updateIntegration } from '~~/server/utils/integrations/manage'

// PATCH /api/manage/partners/<id>/integrations/<integration> { label?, status?: active | paused, config?, secret? }:
// pause or resume, rename, change the settings, replace the key. Owners and staff.
export default defineEventHandler(async (event): Promise<ManageIntegration> => {
  const ctx = await manageContext(event)
  const body = await readBody(event).catch(() => null)
  return updateIntegration(
    ctx,
    partnerParam(getRouterParam(event, 'id')),
    getRouterParam(event, 'integration'),
    body,
  )
})
