/**
 * POST /api/search/miss { query }
 *
 * Logs a search that found nothing, into `search_misses`, so staff can add phrases where visitors' words differ from the
 * content's. Only the query text is stored (plus a running count and dates): no address, nothing about the visitor.
 *
 * The query is searched again here and saved only if it really finds nothing. Each query is saved once an hour per
 * server instance, and each address may post a few a minute. This is the only route that writes to Directus, as the
 * "Portal Server" account; with no DIRECTUS_SERVER_TOKEN it is a logged no-op. A failure is swallowed: logging must
 * never get in the way of searching.
 */
import { z } from 'zod'
import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH } from '#shared/search'

const Body = z.object({ query: z.string().max(SEARCH_MAX_LENGTH * 2) })
const PER_ADDRESS = { limit: 6, windowMs: 60_000 }
const SAVED_FOR_MS = 60 * 60_000
const recent = new Map<string, number>()

export default defineEventHandler(async (event) => {
  const parsed = Body.safeParse(await readBody(event).catch(() => null))
  if (!parsed.success) return { ok: false }
  const query = parsed.data.query.replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX_LENGTH)
  if (query.length < SEARCH_MIN_LENGTH) return { ok: false }

  const address = clientAddress(event)
  // The layer's shared-store limit (Upstash on Vercel), so serverless instances can't multiply the allowance.
  if (address) {
    try {
      await enforceRateLimit(event, `search-miss:${address}`, PER_ADDRESS.limit, PER_ADDRESS.windowMs / 1000)
    } catch {
      return { ok: false }
    }
  }

  if (!serverToken()) {
    console.info('[search] miss not logged: no DIRECTUS_SERVER_TOKEN')
    return { ok: false }
  }

  const key = missKey(query)
  const now = Date.now()
  if (now - (recent.get(key) ?? 0) < SAVED_FOR_MS) return { ok: true }

  // Only a real miss is saved, so the log cannot be filled with queries that do find something.
  const entries = await getSearchIndex().catch(() => null)
  if (!entries || rank(entries, query, 1).length) return { ok: false }

  if (recent.size > 5000) recent.clear()
  recent.set(key, now)
  try {
    return { ok: await writeSearchMiss(query) }
  } catch (error) {
    recent.delete(key)
    console.warn('[search] could not log a miss', (error as Error)?.message)
    return { ok: false }
  }
})
