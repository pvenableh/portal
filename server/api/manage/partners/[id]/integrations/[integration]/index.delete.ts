import { deleteIntegration, type IntegrationRemoved } from '~~/server/utils/integrations/manage'

// DELETE /api/manage/partners/<id>/integrations/<integration>: remove a connection and its stored key. Its events not
// yet live are withdrawn first; its live events stay and become ordinary events. Owners and staff.
export default defineEventHandler(async (event): Promise<IntegrationRemoved> => {
  const ctx = await manageContext(event)
  return deleteIntegration(ctx, partnerParam(getRouterParam(event, 'id')), getRouterParam(event, 'integration'))
})
