/**
 * GET /api/partners/<slug>: one published partner with its services, upcoming published events and published
 * development opportunities. 404 for an unknown or unpublished slug. Public fields only.
 */
import { z } from 'zod'
import type { PartnerDetail } from '#shared/home'
import { serviceSlug } from '#shared/search'
import { cleanRichText } from '../../utils/manageHtml'
import { summarize } from '../../utils/partnerFinder'

const Params = z.object({ slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,199}$/i) })

function toCoordinates(value: unknown): [number, number] | null {
  if (!Array.isArray(value) || value.length < 2) return null
  const [lng, lat] = value
  return typeof lng === 'number' && typeof lat === 'number' ? [lng, lat] : null
}

const today = () => new Date().toISOString().slice(0, 10)

export default defineCachedEventHandler(async (event): Promise<PartnerDetail> => {
  const parsed = Params.safeParse({ slug: getRouterParam(event, 'slug') })
  if (!parsed.success) throw createError({ statusCode: 404, statusMessage: 'Partner not found' })
  const slug = parsed.data.slug.toLowerCase()

  const data = await getServiceData().catch((error) => {
    console.error('[partners] read failed', error?.message)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  })
  const base = data.partners.find((p) => p.slug === slug)
  if (!base) throw createError({ statusCode: 404, statusMessage: 'Partner not found' })

  // The columns the list does not carry. Published only; the id comes from the row we just matched, never the browser.
  const [rows, events, links] = await Promise.all([
    readPublic('partners', {
      fields: ['address', 'address_two', 'city', 'state', 'zip', 'location', 'description'],
      filter: { id: { _eq: base.id }, status: { _eq: 'published' } },
      limit: 1,
    }),
    readPublic('events', {
      fields: ['id', 'title', 'date', 'time', 'location', 'url', 'link'],
      filter: { partner: { _eq: base.id }, status: { _eq: 'published' }, date: { _gte: today() } },
      sort: ['date'],
      limit: 12,
    }).catch(() => []),
    readPublic('development_opportunities', {
      fields: ['id', 'title', 'url', 'type', 'city', 'size', 'status'],
      filter: { status: { _eq: 'published' }, partners: { partners_id: { _eq: base.id } } },
      sort: ['sort', 'title'],
      limit: 12,
    }).catch(() => []),
  ])
  const row = rows[0]
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Partner not found' })

  const coords = row.location?.type === 'Point' ? row.location.coordinates : null
  const names = new Map(data.services.map((s) => [s.id, s.name]))

  return {
    id: base.id,
    name: base.partner,
    slug,
    descriptionHtml: cleanRichText(row.description),
    summary: summarize(row.description, 160),
    logo: base.logo,
    website: base.website,
    phone: base.phone,
    email: base.email,
    category: base.category,
    address: {
      line1: row.address ?? null,
      line2: row.address_two ?? null,
      city: row.city ?? null,
      state: row.state ?? null,
      zip: row.zip ?? null,
    },
    coordinates: toCoordinates(coords),
    services: base.serviceIds
      .filter((id) => names.has(id))
      .map((id) => ({ id, name: names.get(id)!, slug: serviceSlug(names.get(id)) })),
    events: events.map((e) => ({
      id: e.id,
      title: String(e.title ?? ''),
      date: e.date,
      time: e.time ?? null,
      location: e.location ?? null,
      url: e.url ?? null,
      link: e.link ?? null,
    })),
    opportunities: links
      .filter((o) => o.url)
      .map((o) => ({
        id: String(o.id),
        title: String(o.title ?? ''),
        slug: String(o.url),
        type: o.type ?? null,
        city: o.city ?? null,
        size: o.size ?? null,
      })),
  }
}, readCache)
