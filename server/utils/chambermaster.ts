// ChamberMaster event feeds for four county chambers. The API keys come from runtime config (environment) only:
// NUXT_CHAMBERMASTER_OTSEGO_KEY, _CORTLAND_KEY, _TOMPKINS_KEY, _TIOGA_KEY.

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

interface ChamberMasterEvent {
  Id: number
  Status: number
  EventName: string
  Description: string
  StartTime: string
  EndTime: string
  Contact: string
  ContactEmail: string
  LinkUrl: string
  EventRegistrationURL: string
  EventLocation: string
  Admission: string
}

export async function fetchChamberEvents() {
  const keys = useRuntimeConfig().chambermaster
  const configured = FEEDS.filter((feed) => keys[feed.key])
  if (!configured.length) {
    throw createError({ statusCode: 503, statusMessage: 'ChamberMaster keys are not configured' })
  }

  const feeds = await Promise.all(
    configured.map(async (feed) => {
      const response = await fetch(
        `https://secure2.chambermaster.com/api/associations(${feed.association})/events/details?$orderby=StartTime`,
        { headers: { 'X-ApiKey': keys[feed.key] } },
      )
      if (!response.ok) throw createError({ statusCode: 502, statusMessage: `${feed.name}: feed unavailable` })
      const items = (await response.json()) as ChamberMasterEvent[]
      return items
        .filter((item) => item.Status === 2)
        .map((item) => ({
          status: 'published',
          title: item.EventName,
          description: item.Description,
          date: item.StartTime.split('T')[0],
          time: item.StartTime.split('T')[1],
          start: item.StartTime,
          end: item.EndTime,
          contact: item.Contact,
          contact_email: item.ContactEmail,
          link: item.LinkUrl,
          foreign_key: item.Id,
          partner: feed.partner,
          registration_url: item.EventRegistrationURL,
          location: item.EventLocation,
          admission: item.Admission,
        }))
    }),
  )
  return feeds.flat().sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
}
