import { timingSafeEqual } from 'node:crypto'
import type { IntegrationSyncSummary } from '#shared/types/integrations'
import { directusIntegrationStore } from '~~/server/utils/integrations/store'
import { syncAllIntegrations } from '~~/server/utils/integrations/sync'

// GET or POST /api/integrations/sync: the scheduled import of every active connection (docs/manage-upgrade-plan.md
// §8, "Sync"). Private: the caller must send the shared secret INTEGRATIONS_SYNC_SECRET, as `Authorization: Bearer
// <secret>` (what a Vercel schedule sends when the secret is also its CRON_SECRET) or as `x-integrations-secret`.
// With no secret set the route doesn't exist (404). It answers with counts and each connection's outcome, never with
// a feed address or a key.

function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export default defineEventHandler(async (event): Promise<IntegrationSyncSummary> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (event.method !== 'GET' && event.method !== 'POST') throw createError({ statusCode: 405 })
  const expected = (process.env.INTEGRATIONS_SYNC_SECRET || process.env.CRON_SECRET || '').trim()
  if (!expected) throw createError({ statusCode: 404 })
  const bearer = getRequestHeader(event, 'authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  const given = (getRequestHeader(event, 'x-integrations-secret') ?? bearer ?? '').trim()
  if (!given || !sameSecret(given, expected)) throw createError({ statusCode: 401 })
  return syncAllIntegrations({ store: directusIntegrationStore() })
})
