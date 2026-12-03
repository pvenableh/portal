import { createHash } from 'node:crypto'
import { MANAGE_LIMITS } from '#shared/utils/manage'
import { EVENT_CAP, type IntegrationEvent, type IntegrationFetch } from './types'

// Shared by the adapters: the region's clock, and the last step every feed goes through (caps, checks, order).

/** Every imported time is shown in the Southern Tier's own clock. */
export const PORTAL_TZ = 'America/New_York'

export interface Wall {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0')
export const wallDate = (w: Wall) => `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}`
export const wallTime = (w: Wall) => `${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)}`

const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(tz: string): Intl.DateTimeFormat | null {
  if (!formatters.has(tz)) {
    try {
      formatters.set(
        tz,
        new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hourCycle: 'h23',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
          second: 'numeric',
        }),
      )
    } catch {
      return null
    }
    // A feed can name any zone: never keep more than a handful.
    if (formatters.size > 64) formatters.delete(formatters.keys().next().value!)
  }
  return formatters.get(tz) ?? null
}

/** Whether `tz` is a zone this runtime knows (an IANA name). */
export const knownZone = (tz: string) => formatter(tz) !== null

/** The clock reading of an instant in a zone. */
export function wallIn(instant: Date, tz: string = PORTAL_TZ): Wall {
  const parts = Object.fromEntries(
    formatter(tz)!
      .formatToParts(instant)
      .map((p) => [p.type, Number(p.value)]),
  )
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
    second: parts.second!,
  }
}

const asUtc = (w: Wall) => Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second)

/** The instant a clock in `tz` shows `wall` (the later one when a clock change makes it ambiguous or skipped). */
export function instantOf(wall: Wall, tz: string): Date {
  const target = asUtc(wall)
  let guess = target
  for (let i = 0; i < 3; i++) guess += target - asUtc(wallIn(new Date(guess), tz))
  return new Date(guess)
}

/** Today's date in the region, YYYY-MM-DD. */
export const todayIn = (now: Date, tz: string = PORTAL_TZ) => wallDate(wallIn(now, tz))

// ── Field cleaning ──────────────────────────────────────────────────────────────────────────────────────────────

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
}

/** One line of plain text, at most `max` characters. Tags and control characters go. Empty → null. */
export function eventLine(value: unknown, max: number): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const text = String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text ? text.slice(0, max).trim() : null
}

/** An http(s) link, or null. */
export function eventLink(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || text.length > MANAGE_LIMITS.url) return null
  try {
    const url = new URL(text)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

export function eventEmail(value: unknown): string | null {
  const text = eventLine(value, MANAGE_LIMITS.line)
  return text && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? text : null
}

/** Long text (HTML or plain) as sent, capped. Cleaned by the sync. */
export function eventLongText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  return text ? text.slice(0, MANAGE_LIMITS.rich) : null
}

/** `events.foreign_key` is a short string: long or odd ids are hashed so the pair stays a stable upsert key. */
export function eventForeignKey(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const text = String(value).trim()
  if (!text) return null
  // eslint-disable-next-line no-control-regex
  return text.length <= 120 && !/[\u0000-\u001f]/.test(text)
    ? text
    : `sha256:${createHash('sha256').update(text).digest('hex')}`
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}:\d{2}$/
const validDate = (v: string) => DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))

/** What an adapter hands over before the caps: the same fields, unchecked. */
export interface RawEvent {
  foreignKey: unknown
  title: unknown
  date: string
  time: string | null
  endDate?: string | null
  endTime?: string | null
  description?: unknown
  location?: unknown
  admission?: unknown
  link?: unknown
  registrationUrl?: unknown
  contact?: unknown
  contactEmail?: unknown
}

/**
 * The last step for every feed: drop what has no id, title or real date, drop what is already over, keep one event
 * per id, sort by start, cap every field and the run (500 events; `truncated` says the cap was hit).
 */
export function finishEvents(raw: RawEvent[], now: Date = new Date()): IntegrationFetch {
  const today = todayIn(now)
  const seen = new Set<string>()
  const events: IntegrationEvent[] = []
  for (const r of raw) {
    const key = eventForeignKey(r.foreignKey)
    const title = eventLine(r.title, MANAGE_LIMITS.title)
    if (!key || !title || !validDate(r.date) || r.date < today || seen.has(key)) continue
    seen.add(key)
    const time = r.time && TIME.test(r.time) ? r.time : null
    const endDate = r.endDate && validDate(r.endDate) ? r.endDate : null
    const endTime = r.endTime && TIME.test(r.endTime) ? r.endTime : null
    const start = `${r.date}T${time ?? '00:00:00'}`
    const end = endDate ? `${endDate}T${endTime ?? '00:00:00'}` : null
    events.push({
      foreignKey: key,
      title,
      date: r.date,
      time,
      start,
      end: end && end > start ? end : null,
      description: eventLongText(r.description),
      location: eventLine(r.location, MANAGE_LIMITS.short),
      admission: eventLine(r.admission, MANAGE_LIMITS.line),
      link: eventLink(r.link),
      registrationUrl: eventLink(r.registrationUrl),
      contact: eventLine(r.contact, MANAGE_LIMITS.line),
      contactEmail: eventEmail(r.contactEmail),
    })
  }
  events.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
  return { events: events.slice(0, EVENT_CAP), truncated: events.length > EVENT_CAP }
}
