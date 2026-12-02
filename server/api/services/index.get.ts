/** GET /api/services: the published services (`partner_categories`) with how many partners offer each. */
import type { ServiceSummary } from '#shared/search'

export default defineCachedEventHandler(async (): Promise<ServiceSummary[]> => {
  let data
  try {
    data = await getServiceData()
  } catch (error) {
    console.error('[services] read failed', error)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
  const counts = new Map<string, number>()
  for (const p of data.partners) for (const id of p.serviceIds) counts.set(id, (counts.get(id) ?? 0) + 1)
  return data.services.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    icon: s.icon,
    need: s.need,
    partnerCount: counts.get(s.id) ?? 0,
  }))
}, readCache)
