// The Events page's rules, free of Vue and Nuxt so the tests can reach them.
import type { PortalEvent } from '../../shared/directus/rows'

/** Today in the region's time zone as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** A calendar date from "YYYY-MM-DD" without time-zone drift (new Date('2026-12-02') would be the evening before in NY). */
export function parseDay(day: string): Date {
  const [year = 1970, month = 1, date = 1] = day.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, date)
}

export type EventWhen = 'upcoming' | 'past'

export interface EventFilters {
  when?: EventWhen
  county?: string
  category?: string
  q?: string
}

/**
 * Published events only (belt and braces: the route already asks for them), upcoming by default. `upcoming` is today
 * and later, oldest first; `past` is before today, newest first.
 */
export function filterEvents(events: PortalEvent[], filters: EventFilters, today: string): PortalEvent[] {
  const words = (filters.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const past = filters.when === 'past'
  const list = events.filter((event) => {
    if (event.status !== 'published') return false
    const day = event.date.slice(0, 10)
    if (past ? day >= today : day < today) return false
    if (filters.county && event.county?.county !== filters.county) return false
    if (filters.category && event.category !== filters.category) return false
    if (!words.length) return true
    const haystack = `${event.title} ${event.location ?? ''} ${event.partner?.partner ?? ''}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
  const order = past ? -1 : 1
  return list.sort((a, b) => order * (a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')))
}

/** Groups already-sorted events under "December 2026" style headings, keeping their order. */
export function groupByMonth(events: PortalEvent[]): { key: string; label: string; events: PortalEvent[] }[] {
  const groups: { key: string; label: string; events: PortalEvent[] }[] = []
  for (const event of events) {
    const key = event.date.slice(0, 7)
    let group = groups.at(-1)
    if (!group || group.key !== key) {
      group = {
        key,
        label: parseDay(event.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        events: [],
      }
      groups.push(group)
    }
    group.events.push(event)
  }
  return groups
}

export function formatClock(time: string | null | undefined): string {
  if (!time) return ''
  const [hours = '0', minutes = '0'] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes))
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export const formatLongDate = (day: string) =>
  parseDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

export const EVENT_CATEGORY_LABELS: Record<string, string> = { business: 'Business', fun: 'Fun and community' }
