import type { Asset } from '#shared/directus/schema'

export default defineCachedEventHandler(
  () =>
    readCollection<Asset>('assets', {
      fields: ['*'],
      filter: { status: { _eq: 'published' } },
      limit: 1000,
    }),
  readCache,
)
