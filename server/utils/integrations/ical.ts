import ICAL from 'ical.js'
import { z } from 'zod'
import { INTEGRATION_LIMITS } from '#shared/utils/integrations'
import { FeedError, checkFeedUrl, fetchFeed } from './feed'
import {
  PORTAL_TZ,
  finishEvents,
  instantOf,
  knownZone,
  todayIn,
  wallDate,
  wallIn,
  wallTime,
  type RawEvent,
  type Wall,
} from './normalise'
import { EVENT_CAP, testWithFetch, type IntegrationProvider, type ProviderDeps } from './types'

// A public calendar feed (.ics): Google Calendar, Outlook, Eventbrite organizer feeds, Localist, The Events Calendar
// and most others. No secret.
//
// Parsing is ical.js (Mozilla's parser, no dependencies of its own): line unfolding, escaping, parameters, and above
// all repeating events (RRULE, EXDATE and changed occurrences), which a hand-written parser would get wrong and which
// most real calendars use. Time zones are not left to it: an event's clock reading and its TZID are read as written and
// converted here with the runtime's own zone data, so nothing a feed declares is registered globally.

export interface IcalConfig {
  url: string
}

/** Repeating events are expanded this far ahead. */
const HORIZON_DAYS = 180
/** A hostile feed can't make the parser spin: components read, occurrences stepped through, occurrences kept per event. */
const MAX_COMPONENTS = 5000
const MAX_STEPS = 50_000
const MAX_PER_SERIES = 60

type Time = InstanceType<typeof ICAL.Time>
type Component = InstanceType<typeof ICAL.Component>

function wallOf(time: Time): Wall {
  return {
    year: time.year,
    month: time.month,
    day: time.day,
    hour: time.hour,
    minute: time.minute,
    second: time.second,
  }
}

/** A DTSTART/DTEND value in the region's clock. `tzid` is the property's TZID parameter, if any. */
function regional(time: Time, tzid: string | null): { date: string; time: string | null } {
  const wall = wallOf(time)
  if (time.isDate) return { date: wallDate(wall), time: null }
  const utc = time.zone?.tzid === 'UTC'
  // A zone we don't know (a Windows name, a made-up one) or no zone at all: the clock reading is taken as local.
  const zone = utc ? 'UTC' : tzid && knownZone(tzid) ? tzid : null
  const local = zone && zone !== PORTAL_TZ ? wallIn(instantOf(wall, zone)) : wall
  return { date: wallDate(local), time: wallTime(local) }
}

const tzidOf = (component: Component, name: string): string | null => {
  const value = component.getFirstProperty(name)?.getParameter('tzid')
  return typeof value === 'string' ? value : null
}

const text = (component: Component, name: string): string | null => {
  const value = component.getFirstPropertyValue(name)
  return typeof value === 'string' ? value : null
}

function organizer(component: Component): { contact: string | null; contactEmail: string | null } {
  const prop = component.getFirstProperty('organizer')
  if (!prop) return { contact: null, contactEmail: null }
  const cn = prop.getParameter('cn')
  const value = prop.getFirstValue()
  const mail = typeof value === 'string' && /^mailto:/i.test(value) ? value.replace(/^mailto:/i, '') : null
  return { contact: typeof cn === 'string' ? cn : null, contactEmail: mail }
}

function toRaw(component: Component, key: string, start: Time, end: Time | null): RawEvent {
  const from = regional(start, tzidOf(component, 'dtstart'))
  // DTEND of an all-day event is the morning after; an end is only kept when it is later than the start anyway.
  const to = end ? regional(end, tzidOf(component, 'dtend') ?? tzidOf(component, 'dtstart')) : null
  return {
    foreignKey: key,
    title: text(component, 'summary'),
    date: from.date,
    time: from.time,
    endDate: to && to.time ? to.date : null,
    endTime: to?.time ?? null,
    description: text(component, 'description'),
    location: text(component, 'location'),
    link: text(component, 'url'),
    ...organizer(component),
  }
}

const cancelled = (component: Component) => (text(component, 'status') ?? '').toUpperCase() === 'CANCELLED'

/** Every upcoming event in a calendar, repeating ones expanded up to 180 days ahead. Throws FeedError('parse'). */
export function parseIcal(source: string, now: Date = new Date()): RawEvent[] {
  let calendar: Component
  try {
    calendar = new ICAL.Component(ICAL.parse(source))
  } catch {
    throw new FeedError('parse', 'That address didn’t return a calendar feed.')
  }
  if (calendar.name !== 'vcalendar') throw new FeedError('parse', 'That address didn’t return a calendar feed.')

  const today = todayIn(now)
  const horizon = todayIn(new Date(now.getTime() + HORIZON_DAYS * 86_400_000))
  const components = calendar.getAllSubcomponents('vevent').slice(0, MAX_COMPONENTS)

  // A changed occurrence of a repeating event is its own VEVENT with the same UID and a RECURRENCE-ID.
  const masters: Component[] = []
  const changes = new Map<string, Component[]>()
  for (const c of components) {
    const uid = text(c, 'uid')
    if (uid && c.hasProperty('recurrence-id')) changes.set(uid, [...(changes.get(uid) ?? []), c])
    else masters.push(c)
  }

  const out: RawEvent[] = []
  let steps = 0
  for (const master of masters) {
    if (out.length > EVENT_CAP * 2) break
    try {
      const event = new ICAL.Event(master)
      const uid = event.uid || `${event.summary ?? ''}|${master.getFirstPropertyValue('dtstart') ?? ''}`
      if (!event.startDate) continue
      if (!event.isRecurring()) {
        if (!cancelled(master)) out.push(toRaw(master, uid, event.startDate, event.endDate ?? null))
        changes.delete(event.uid)
        continue
      }
      for (const change of changes.get(event.uid) ?? []) event.relateException(change)
      changes.delete(event.uid)
      const iterator = event.iterator()
      let kept = 0
      for (let next = iterator.next(); next && kept < MAX_PER_SERIES; next = iterator.next()) {
        if (++steps > MAX_STEPS) break
        const day = wallDate(wallOf(next))
        if (day > horizon) break
        // A day of slack on the past side: the region's date can differ from the feed's by one.
        if (day < today && day !== todayIn(new Date(now.getTime() - 86_400_000))) continue
        const occurrence = event.getOccurrenceDetails(next)
        const component = occurrence.item.component
        if (cancelled(component)) continue
        out.push(toRaw(component, `${uid}#${day.replace(/-/g, '')}`, occurrence.startDate, occurrence.endDate ?? null))
        kept++
      }
    } catch {
      // One event the parser can't make sense of doesn't cost the rest of the calendar.
      continue
    }
  }
  // Changed occurrences whose series isn't in the feed stand on their own.
  for (const [uid, list] of changes) {
    for (const c of list) {
      try {
        const event = new ICAL.Event(c)
        if (!event.startDate || cancelled(c)) continue
        const day = wallDate(wallOf(event.startDate))
        out.push(toRaw(c, `${uid}#${day.replace(/-/g, '')}`, event.startDate, event.endDate ?? null))
      } catch {
        continue
      }
    }
  }
  return out
}

async function fetchEvents(config: IcalConfig, _secret: string | null, deps: ProviderDeps = {}) {
  const { text: body } = await fetchFeed(
    config.url,
    { accept: 'text/calendar, text/plain;q=0.8, */*;q=0.5' },
    deps.feed,
  )
  return finishEvents(parseIcal(body, deps.now), deps.now)
}

/** `webcal://` is how calendar apps hand out the same https address. */
const feedUrl = z
  .string('Paste the calendar’s address.')
  .transform((s) => s.trim().replace(/^webcals?:\/\//i, 'https://'))
  .pipe(
    z
      .string()
      .min(1, 'Paste the calendar’s address.')
      .max(INTEGRATION_LIMITS.url, 'That address is too long.')
      .refine((v) => {
        try {
          checkFeedUrl(v)
          return true
        } catch {
          return false
        }
      }, 'Use a public calendar address starting with https://'),
  )

export const icalProvider: IntegrationProvider<IcalConfig> = {
  id: 'ical',
  name: 'Calendar feed (iCal)',
  description:
    'Imports events from a public calendar address (.ics): Google Calendar, Outlook, Eventbrite, Localist and most others.',
  needsSecret: false,
  fields: [
    {
      key: 'url',
      label: 'Calendar address',
      kind: 'url',
      required: true,
      hint: 'The public “iCal” or “.ics” link of the calendar. It must start with https://',
      placeholder: 'https://calendar.example.org/events.ics',
    },
  ],
  config: z.object({ url: feedUrl }),
  sourceKey: (config) => `ical:${config.url.toLowerCase()}`,
  fetchEvents,
  test: (config, secret, deps) => testWithFetch(() => fetchEvents(config, secret, deps)),
}
