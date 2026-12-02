import type { Partner } from '#shared/directus/schema'

export default defineCachedEventHandler(
  () =>
    readCollection<Partner>('partners', {
      fields: [
        'id',
        'category',
        'email',
        'logo',
        'partner',
        'phone',
        'service_one.name',
        'service_two.name',
        'service_three.name',
        'service_four.name',
        'sort',
        'status',
        'website',
      ],
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }),
  readCache,
)
