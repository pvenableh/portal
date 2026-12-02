/**
 * GET /api/services/<id or slug>/partners: the partners offering one service ("I'm looking for site selection").
 * `id` is the service's uuid or its slug ("site-selection"). 404 for a service that does not exist.
 */
import { z } from 'zod'
import type { ServicePartner } from '#shared/search'

const Params = z.object({
  id: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/i),
})

export default defineCachedEventHandler(async (event): Promise<ServicePartner[]> => {
  const parsed = Params.safeParse({ id: getRouterParam(event, 'id') })
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Invalid service' })
  const key = parsed.data.id.toLowerCase()

  let data
  try {
    data = await getServiceData()
  } catch (error) {
    console.error('[services] read failed', error)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
  const service = data.services.find((s) => s.id === key || s.slug === key)
  if (!service) throw createError({ statusCode: 404, statusMessage: 'No such service' })

  const names = new Map(data.services.map((s) => [s.id, s.name]))
  return data.partners
    .filter((p) => p.serviceIds.includes(service.id))
    .map((p) => ({
      id: p.id,
      name: p.partner,
      slug: p.slug,
      description: p.description,
      logo: p.logo,
      website: p.website,
      phone: p.phone,
      email: p.email,
      city: p.city,
      category: p.category,
      services: p.serviceIds.map((id) => ({ id, name: names.get(id)! })),
    }))
}, readCache)
