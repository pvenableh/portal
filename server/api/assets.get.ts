import type { Asset } from '#shared/directus/schema'

export default defineCachedEventHandler(
  () =>
    readCollection<Asset>('assets', {
      fields: ['id', 'name', 'category', 'address', 'city', 'state', 'zip', 'website', 'image', 'location'],
      filter: { status: { _eq: 'published' } },
      limit: 1000,
    }),
  readCache,
)
