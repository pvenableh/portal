import { createDirectus, rest, staticToken, readItems } from '@directus/sdk'
import type { Schema } from '#shared/directus/schema'

// The portal reads the shared ST8 Directus (manage.so-tier.com) only on the server and only what the public role may
// read. Pages never call Directus: they call the cached routes under server/api/.
//
// Today there is one client, the public one. The accounts session adds the other two beside it, the same shape as
// Insider's server/utils/directus.ts: `getDirectus()` (the scoped "Portal Server" service account) and
// `getUserDirectus(token)` (a signed-in member), both wrapped in st8-auth's `withDirectusRetry`.

/**
 * Directus client for public reads. Tokenless unless DIRECTUS_READ_TOKEN is set (a read-only token, e.g. to see a
 * staging collection locally). Never put the admin DIRECTUS_TOKEN here: that one is for scripts/ only.
 */
export function getPublicDirectus() {
  const config = useRuntimeConfig()
  const client = createDirectus<Schema>(config.public.directusUrl).with(rest())
  return config.directusReadToken ? client.with(staticToken(config.directusReadToken)) : client
}

type Query = Record<string, unknown>

/** The (non-singleton) collections the portal reads. Add a name here when a route reads a new one. */
type PortalCollection =
  'pages' | 'news' | 'partners' | 'industries' | 'projects' | 'development_opportunities' | 'events' | 'assets'

/**
 * Reads items from one collection with the public client. The route decides the query: callers never pass a query
 * through from the browser. Failures answer 502 instead of leaking Directus's error.
 */
export async function readCollection<T>(collection: PortalCollection, query: Query = {}): Promise<T[]> {
  try {
    const items = await getPublicDirectus().request(readItems(collection, query as never))
    return items as unknown as T[]
  } catch (error) {
    console.error(`directus: reading ${collection} failed`, error)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
}
