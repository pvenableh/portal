import type { Industry } from '#shared/directus/schema'

export default defineCachedEventHandler(
  () =>
    readCollection<Industry>('industries', {
      fields: [
        'id',
        'name',
        'short_name',
        'color',
        'description',
        'statistics.title',
        'statistics.number',
        'statistics.description',
        'statistics.year',
        'statistics.county.county',
      ],
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }),
  readCache,
)
