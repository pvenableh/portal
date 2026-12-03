import { chambermasterProvider } from './integrations/chambermaster'

// The four county chambers whose ChamberMaster keys live in the environment (NUXT_CHAMBERMASTER_OTSEGO_KEY,
// _CORTLAND_KEY, _TOMPKINS_KEY, _TIOGA_KEY). This is the fallback from before organizations could connect a feed
// themselves (docs/manage-upgrade-plan.md §8): the reading and tidying is the ChamberMaster adapter's
// (server/utils/integrations/chambermaster.ts), and the only caller is GET /api/chambermaster-events. Once each chamber
// is a `partner_integrations` row, the keys, this file and that route can go.

interface ChamberFeed {
  name: string
  association: number
  /** `partners.id` of the chamber in Directus. */
  partner: number
  key: 'otsegoKey' | 'cortlandKey' | 'tompkinsKey' | 'tiogaKey'
}

const FEEDS: ChamberFeed[] = [
  { name: 'Otsego County Chamber of Commerce', association: 2635, partner: 9, key: 'otsegoKey' },
  { name: 'Cortland County Chamber of Commerce', association: 2928, partner: 11, key: 'cortlandKey' },
  { name: 'Tompkins County Chamber of Commerce', association: 1313, partner: 20, key: 'tompkinsKey' },
  { name: 'Tioga County Chamber of Commerce', association: 2820, partner: 7, key: 'tiogaKey' },
]

export async function fetchChamberEvents() {
  const keys = useRuntimeConfig().chambermaster
  const configured = FEEDS.filter((feed) => keys[feed.key])
  if (!configured.length) {
    throw createError({ statusCode: 503, statusMessage: 'ChamberMaster keys are not configured' })
  }

  const feeds = await Promise.all(
    configured.map(async (feed) => {
      const { events } = await chambermasterProvider
        .fetchEvents({ association: feed.association }, keys[feed.key])
        .catch(() => {
          throw createError({ statusCode: 502, statusMessage: `${feed.name}: feed unavailable` })
        })
      return events.map((event) => ({
        status: 'published',
        title: event.title,
        description: event.description,
        date: event.date,
        time: event.time,
        start: event.start,
        end: event.end,
        contact: event.contact,
        contact_email: event.contactEmail,
        link: event.link,
        foreign_key: event.foreignKey,
        partner: feed.partner,
        registration_url: event.registrationUrl,
        location: event.location,
        admission: event.admission,
      }))
    }),
  )
  return feeds.flat().sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
}
