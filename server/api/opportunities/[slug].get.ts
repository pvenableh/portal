import type { DevelopmentOpportunity } from '#shared/directus/schema'

export default defineCachedEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  if (!/^[\w-]{1,200}$/.test(slug)) throw createError({ statusCode: 404, statusMessage: 'Property Not Found' })
  const [property] = await readCollection<DevelopmentOpportunity>('development_opportunities', {
    fields: [
      '*',
      'images.directus_files_id',
      'counties.counties_id.county',
      'partners.partners_id.partner',
      'partners.partners_id.email',
      'partners.partners_id.phone',
    ],
    filter: { url: { _eq: slug }, status: { _eq: 'published' } },
    limit: 1,
  })
  if (!property) throw createError({ statusCode: 404, statusMessage: 'Property Not Found' })
  return property
}, readCache)
