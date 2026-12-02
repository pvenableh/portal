/**
 * GET /api/home/stats: live counts for the home page, from Directus (published rows only). Each count that cannot be
 * read comes back null, and the page leaves that figure out rather than showing a made-up one.
 */
import { aggregate } from '@directus/sdk'
import type { HomeStats } from '#shared/home'

type Filter = Record<string, unknown>

async function count(collection: string, filter: Filter): Promise<number | null> {
  try {
    const rows = (await getPublicDirectus().request(
      aggregate(collection as never, { aggregate: { count: '*' }, query: { filter } } as never),
    )) as { count: string | number }[]
    const n = Number(rows[0]?.count)
    return Number.isFinite(n) ? n : null
  } catch (error) {
    console.warn(`[home] could not count ${collection}`, (error as Error)?.message)
    return null
  }
}

const published = { status: { _eq: 'published' } }
const assetIn = (category: string): Filter => ({ ...published, category: { _eq: category } })

export default defineCachedEventHandler(async (): Promise<HomeStats> => {
  const today = new Date().toISOString().slice(0, 10)
  const [
    partners,
    upcomingEvents,
    regionalAssets,
    parks,
    craftBeverages,
    carousels,
    opportunities,
    industries,
    partnerData,
  ] = await Promise.all([
    count('partners', published),
    count('events', { ...published, date: { _gte: today } }),
    count('assets', published),
    count('assets', assetIn('Parks / Campgrounds / Trails')),
    count('assets', assetIn('Craft Beverages')),
    count('assets', assetIn('Carousel')),
    count('development_opportunities', published),
    count('industries', published),
    // `category` is a JSON list, which the API cannot filter on: count from the partners the finder already holds.
    getServiceData().catch(() => null),
  ])
  const inCategory = (name: string) =>
    partnerData ? partnerData.partners.filter((p) => p.category.includes(name)).length : null
  return {
    partners,
    upcomingEvents,
    regionalAssets,
    parks,
    craftBeverages,
    carousels,
    opportunities,
    industries,
    chambers: inCategory('Chamber'),
    economicDevelopers: inCategory('Economic Developer'),
    startUpHubs: inCategory('Start Up Assistance'),
    planners: inCategory('Planner'),
  }
}, readCache)
