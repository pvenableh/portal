import type { IntegrationSyncResult } from '#shared/types/integrations'
import { syncIntegrationNow } from '~~/server/utils/integrations/manage'

// POST /api/manage/partners/<id>/integrations/<integration>/sync: import this connection's events now ("Sync now").
// New and changed events arrive in review. Owners and staff; rate limited per person.
export default defineEventHandler(async (event): Promise<IntegrationSyncResult> => {
  const ctx = await manageContext(event)
  return syncIntegrationNow(ctx, partnerParam(getRouterParam(event, 'id')), getRouterParam(event, 'integration'))
})
