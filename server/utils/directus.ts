import { createDirectus, rest, staticToken, readItems } from '@directus/sdk'
import type { Schema } from '#shared/directus/schema'

// The portal reads the shared ST8 Directus (manage.so-tier.com) only on the server and only what the public role may
// read. Pages never call Directus: they call the cached routes under server/api/.
//
// Three clients:
// - `getPublicDirectus()`: the public role, for the cached read routes.
// - `getDirectus()`: the scoped "Portal Server" service account. The st8-auth layer uses it for sign-in and access, and
//   /manage uses it for every write after the route's ownership check. It can never publish.
// - `getUserDirectus(token)`: a signed-in person with their own token (read-only for members and contributors; a
//   moderator's can set `status`). Route code gets one from the layer's `getUserClient(event)`.
// The last two are the st8-auth host contract and are wrapped in its `withDirectusRetry` (a busy Directus answers 503
// with Retry-After instead of a 500).

/**
 * Directus client for public reads. Tokenless unless DIRECTUS_READ_TOKEN is set (a read-only token, e.g. to see a
 * staging collection locally). Never put the admin DIRECTUS_TOKEN here: that one is for scripts/ only.
 */
export function getPublicDirectus() {
  const config = useRuntimeConfig()
  const client = createDirectus<Schema>(config.public.directusUrl).with(rest())
  return config.directusReadToken ? client.with(staticToken(config.directusReadToken)) : client
}

/** The server token, read at call time so it is never baked into the build. Never logged. */
function serverTokenValue(): string | undefined {
  return (useRuntimeConfig().directusServerToken as string | undefined) || process.env.DIRECTUS_SERVER_TOKEN?.trim() || undefined
}

/**
 * Directus client for the portal server, authenticated as the scoped "Portal Server" account (DIRECTUS_SERVER_TOKEN).
 * Its exact reach is in docs/directus/portal-schema.md §4. Never the admin DIRECTUS_TOKEN: that one is for scripts/.
 */
export function getDirectus() {
  const config = useRuntimeConfig()
  const token = serverTokenValue()
  if (!token) throw createError({ statusCode: 500, statusMessage: 'DIRECTUS_SERVER_TOKEN is not configured' })
  return withDirectusRetry(createDirectus<Schema>(config.public.directusUrl).with(staticToken(token)).with(rest()))
}

/** Directus client acting as a signed-in person, with their own access token (from `getUserClient(event)`). */
export function getUserDirectus(token: string) {
  const config = useRuntimeConfig()
  return withDirectusRetry(createDirectus<Schema>(config.public.directusUrl).with(staticToken(token)).with(rest()))
}

type Query = Record<string, unknown>

const INTERNAL_FIELDS = ['owner', 'user_created', 'user_updated', 'submitted_by']

/** The (non-singleton) collections the portal reads. Add a name here when a route reads a new one. */
type PortalCollection =
  'pages' | 'news' | 'partners' | 'industries' | 'projects' | 'development_opportunities' | 'events' | 'assets'

/**
 * Reads items from one collection with the public client. The route decides the query: callers never pass a query
 * through from the browser. Failures answer 502 instead of leaking Directus's error.
 */
export async function readCollection<T>(collection: PortalCollection, query: Query = {}): Promise<T[]> {
  try {
    const items = (await getPublicDirectus().request(readItems(collection, query as never))) as Record<string, unknown>[]
    // Who created or submitted a row is internal: the pages never show it, so it never leaves the server.
    for (const item of items) for (const key of INTERNAL_FIELDS) Reflect.deleteProperty(item, key)
    return items as unknown as T[]
  } catch (error) {
    console.error(`directus: reading ${collection} failed`, error)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
}
