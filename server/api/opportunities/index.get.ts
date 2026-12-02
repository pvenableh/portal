import type { DevelopmentOpportunity } from '#shared/directus/schema'

export default defineCachedEventHandler(
  () =>
    readCollection<DevelopmentOpportunity>('development_opportunities', {
      fields: ['*', 'images.directus_files_id', 'counties.counties_id.county', 'partners.partners_id.partner'],
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }),
  readCache,
)
