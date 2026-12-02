import type { PortalEvent } from '#shared/directus/schema'

// Published events from the first day of the current month on, as the old page asked for them.
export default defineCachedEventHandler(async () => {
  const now = new Date()
  const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  return readCollection<PortalEvent>('events', {
    fields: ['*', { partner: ['*'] }],
    filter: { status: { _eq: 'published' }, date: { _gte: firstDay } },
    sort: ['start', 'time'],
    limit: 500,
  })
}, readCache)
