import type { Project } from '#shared/directus/rows'

// `?limit=3` is how the home page asks for a few; anything else gets every project that is public (not archived, draft or in review).
export default defineCachedEventHandler((event) => {
  const limit = Number(getQuery(event).limit)
  return readCollection<Project>('projects', {
    fields: ['*', 'counties.counties_id.county'],
    filter: { status: { _nin: ['archived', 'draft', 'in_review', 'deleted'] } },
    limit: Number.isInteger(limit) && limit > 0 && limit <= 100 ? limit : -1,
  })
}, readCache)
