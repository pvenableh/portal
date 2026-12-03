import type { ManageIntegrationList } from '#shared/types/integrations'
import { listIntegrations } from '~~/server/utils/integrations/manage'

// GET /api/manage/partners/<id>/integrations: the organization's connections. Owners and staff also get the settings,
// the key's last four characters and what can be connected; editors get the status only. Never a key.
export default defineEventHandler(async (event): Promise<ManageIntegrationList> => {
  const ctx = await manageContext(event)
  return listIntegrations(ctx, partnerParam(getRouterParam(event, 'id')))
})
