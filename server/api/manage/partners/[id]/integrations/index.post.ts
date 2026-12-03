import type { ManageIntegration } from '#shared/types/integrations'
import { createIntegration } from '~~/server/utils/integrations/manage'

// POST /api/manage/partners/<id>/integrations { provider, label?, config, secret? }: connect a platform. Owners and
// staff. The key is encrypted before it is stored and is never sent back.
export default defineEventHandler(async (event): Promise<ManageIntegration> => {
  const ctx = await manageContext(event)
  const body = await readBody(event).catch(() => null)
  return createIntegration(ctx, partnerParam(getRouterParam(event, 'id')), body)
})
