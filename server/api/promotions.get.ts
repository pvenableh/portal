import type { PromotionsResponse } from '#shared/promotions'

// The featured spots that are live today, split by placement, with public fields only. The rows are cached for five
// minutes; the date rule runs on every request, so a spot that ends or starts today flips without waiting for staff.
const cachedRows = defineCachedFunction(() => fetchPublishedPromotions(), {
  name: 'promotions',
  getKey: () => 'published',
  maxAge: readCache.maxAge,
  staleMaxAge: readCache.staleMaxAge,
  swr: true,
})

export default defineEventHandler(async (event): Promise<PromotionsResponse> => {
  setResponseHeader(event, 'cache-control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600')
  return groupPromotions(await cachedRows(), todayInNewYork())
})
