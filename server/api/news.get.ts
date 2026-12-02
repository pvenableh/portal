import type { News } from '#shared/directus/rows'

export default defineCachedEventHandler(
  () =>
    readCollection<News>('news', {
      fields: ['*'],
      sort: '-date_published',
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }),
  readCache,
)
