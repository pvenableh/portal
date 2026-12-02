import type { PortalEvent } from '#shared/directus/rows'

// Every published event. The page hides past ones by default and lets the visitor look back, so the route does not cut
// at today. `in_review` and `draft` rows (a member's submission waiting for staff) are never returned.
export default defineCachedEventHandler(
  () =>
    readCollection<PortalEvent>('events', {
      fields: [
        'id',
        'status',
        'title',
        'date',
        'time',
        'start',
        'end',
        'description',
        'link',
        'link_title',
        'registration_url',
        'admission',
        'location',
        'category',
        'county.county',
        { partner: ['id', 'partner', 'website'] },
      ],
      filter: { status: { _eq: 'published' } },
      sort: ['date', 'time'],
      limit: 1000,
    }),
  readCache,
)
