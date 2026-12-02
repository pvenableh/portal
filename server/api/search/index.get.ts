/**
 * GET /api/search?q=…&limit=…
 *
 * Plain-language search across services, partners, journeys, public investments, development opportunities, events,
 * news, industries, regional assets, podcast episodes and the site's pages. Ranked, then grouped by type. See
 * server/utils/searchIndex.ts for how the index is built and server/utils/searchRank.ts for the ranking.
 */
import { z } from 'zod'
import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH, type SearchResponse } from '#shared/search'

const Query = z.object({
  q: z.string().max(SEARCH_MAX_LENGTH).default(''),
  limit: z.coerce.number().int().min(1).max(40).default(20),
})

export default defineEventHandler(async (event): Promise<SearchResponse> => {
  const parsed = Query.safeParse(getQuery(event))
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Invalid search query' })
  const { q, limit } = parsed.data
  const query = q.replace(/\s+/g, ' ').trim()

  // Answers are cheap to recompute but identical for everyone: let the CDN hold them briefly.
  setResponseHeader(event, 'cache-control', 'public, s-maxage=60, stale-while-revalidate=300')
  if (query.length < SEARCH_MIN_LENGTH) return { query, results: [], groups: [], suggestions: [] }

  let entries
  try {
    entries = await getSearchIndex()
  } catch (error) {
    console.error('[search] index unavailable', error)
    throw createError({ statusCode: 502, statusMessage: 'Search is unavailable right now' })
  }
  // Rank deeper than the response so each group has its own best hits.
  return buildResponse(query, rank(entries, query, 120), suggest(entries, query), limit)
})
