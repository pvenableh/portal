/**
 * GET /api/search/related?url=/partners/…
 *
 * The three highest-scoring other rows for a page's own title, need and phrases (searchRank.ts `related`). Nothing for
 * an address the index does not hold, so a "Related" section simply does not show.
 */
import { z } from 'zod'
import type { SearchResult } from '#shared/search'

const Query = z.object({ url: z.string().max(300).startsWith('/') })

export default defineEventHandler(async (event): Promise<SearchResult[]> => {
  const parsed = Query.safeParse(getQuery(event))
  if (!parsed.success) return []
  setResponseHeader(event, 'cache-control', 'public, s-maxage=300, stale-while-revalidate=600')
  try {
    return related(await getSearchIndex(), parsed.data.url, 3)
  } catch {
    return []
  }
})
