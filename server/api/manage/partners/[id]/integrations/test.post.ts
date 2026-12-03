import type { IntegrationTestResult } from '#shared/types/integrations'
import { testNewIntegration } from '~~/server/utils/integrations/manage'

// POST /api/manage/partners/<id>/integrations/test { provider, config, secret? }: try a connection before saving it.
// Reads the feed once and stores nothing. Owners and staff; rate limited per person.
export default defineEventHandler(async (event): Promise<IntegrationTestResult> => {
  const ctx = await manageContext(event)
  const body = await readBody(event).catch(() => null)
  return testNewIntegration(ctx, partnerParam(getRouterParam(event, 'id')), body)
})
