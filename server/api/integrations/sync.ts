import type { IntegrationSyncSummary } from '#shared/types/integrations'
import { emailOwnersAboutFailure } from '../../utils/integrations/notify'
import { directusIntegrationStore } from '../../utils/integrations/store'
import { syncAllIntegrations } from '../../utils/integrations/sync'
import { syncAuthorized, syncSecret } from '../../utils/integrations/syncAuth'

// GET or POST /api/integrations/sync: the scheduled import of every active connection (docs/manage-upgrade-plan.md
// §8, "Sync"), run every six hours by the Vercel Schedule `integrations-sync` in vercel.json. Private: the caller must
// send the shared secret (integrations/syncAuth.ts). Without it, or with no secret set, the route answers 404, as if
// it didn't exist. It answers with counts and each connection's outcome, never with a feed address or a key.

export default defineEventHandler(async (event): Promise<IntegrationSyncSummary> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const authorized = syncAuthorized(
    {
      authorization: getRequestHeader(event, 'authorization'),
      'x-integrations-secret': getRequestHeader(event, 'x-integrations-secret'),
    },
    syncSecret(),
  )
  if (!authorized) throw createError({ statusCode: 404 })
  if (event.method !== 'GET' && event.method !== 'POST') throw createError({ statusCode: 405 })
  return syncAllIntegrations({ store: directusIntegrationStore(), notify: emailOwnersAboutFailure })
})
