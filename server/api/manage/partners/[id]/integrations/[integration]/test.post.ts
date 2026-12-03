import type { IntegrationTestResult } from '#shared/types/integrations'
import { testIntegration } from '~~/server/utils/integrations/manage'

// POST /api/manage/partners/<id>/integrations/<integration>/test: try a saved connection with its stored key. Changes
// nothing. Owners and staff; rate limited per person.
export default defineEventHandler(async (event): Promise<IntegrationTestResult> => {
  const ctx = await manageContext(event)
  return testIntegration(ctx, partnerParam(getRouterParam(event, 'id')), getRouterParam(event, 'integration'))
})
