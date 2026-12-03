import { deleteIntegration } from '~~/server/utils/integrations/manage'

// DELETE /api/manage/partners/<id>/integrations/<integration>: remove a connection and its stored key. The events it
// imported stay as they are. Owners and staff.
export default defineEventHandler(async (event): Promise<{ id: string; removed: true }> => {
  const ctx = await manageContext(event)
  return deleteIntegration(ctx, partnerParam(getRouterParam(event, 'id')), getRouterParam(event, 'integration'))
})
