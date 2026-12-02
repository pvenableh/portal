import type { Asset } from '#shared/directus/rows'

export default defineCachedEventHandler(
  () =>
    readCollection<Asset>('assets', {
      fields: ['id', 'name', 'category', 'address', 'city', 'state', 'zip', 'website', 'image', 'location', 'county.county'],
      filter: { status: { _eq: 'published' } },
      limit: 1000,
    }),
  readCache,
)
