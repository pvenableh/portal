/**
 * The guard rails around POST /api/ask, as plain functions so they can be tested without a server or a model.
 *
 *  - who may call (JSON bodies only, same-origin only);
 *  - what the question may look like (length cap, no angle brackets, so it cannot close the tag it is wrapped in);
 *  - what a caller may spend (per address a minute and a day, per instance an hour, in counters of their own that
 *    ordinary traffic cannot evict);
 *  - what an answer may say (no web address, email or phone number that is not in the records the model was given).
 */
import { ASK_MAX_LENGTH } from '#shared/search'

// --- Callers ------------------------------------------------------------------------------------------------------

export interface Refusal {
  status: number
  message: string
  retryAfter?: number
}

/**
 * Only this site's own pages may ask. A form post or a no-cors fetch from another site cannot send a JSON body without
 * a preflight, which this route never approves; a browser also says where the request came from.
 */
export function checkAskSource(contentType: string | undefined, fetchSite: string | undefined): Refusal | null {
  if (!/^application\/json\b/i.test(contentType ?? '')) return { status: 415, message: 'Send JSON.' }
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return { status: 403, message: 'Not allowed.' }
  return null
}

// --- Questions ----------------------------------------------------------------------------------------------------

/** Capped, with angle brackets and runs of whitespace removed. */
export function cleanQuestion(raw: unknown): string {
  const text = typeof raw === 'string' ? raw : ''
  return text.slice(0, ASK_MAX_LENGTH).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Key for the answer cache: the same question asked in different case or punctuation is one question. */
export const cacheKey = (q: string) =>
  q
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

// --- Spending -----------------------------------------------------------------------------------------------------

export interface SpendLimits {
  perAddressMinute: number
  perAddressDay: number
  perInstanceHour: number
  maxAddresses: number
}

export const DEFAULT_SPEND_LIMITS: SpendLimits = {
  perAddressMinute: 6,
  perAddressDay: 60,
  perInstanceHour: 600,
  maxAddresses: 20_000,
}

/**
 * Counts paid questions. `spend()` returns null when the question may go ahead (and counts it), or a refusal. Nothing is
 * ever evicted early: when the address table is full of today's entries, new addresses are refused (search still works
 * for them) rather than old counts being forgotten.
 */
export function createSpendLimiter(limits: SpendLimits = DEFAULT_SPEND_LIMITS) {
  const minutes = new Map<string, number[]>()
  const days = new Map<string, { day: number; count: number }>()
  let hour = { start: 0, count: 0 }

  return {
    spend(address: string | undefined, now = Date.now()): Refusal | null {
      if (now - hour.start >= 3_600_000) hour = { start: now, count: 0 }
      if (hour.count >= limits.perInstanceHour) {
        return { status: 429, message: 'Ask SO-TIER is busy. Please try again later.', retryAfter: 600 }
      }
      if (address) {
        const today = Math.floor(now / 86_400_000)
        if (days.size >= limits.maxAddresses && !days.has(address)) {
          for (const [key, d] of days) if (d.day !== today) days.delete(key)
          for (const [key, hits] of minutes)
            if (!hits.length || now - hits[hits.length - 1]! >= 60_000) minutes.delete(key)
          if (days.size >= limits.maxAddresses) {
            return { status: 429, message: 'Ask SO-TIER is busy. Please try again later.', retryAfter: 3600 }
          }
        }
        const day = days.get(address)
        const used = day?.day === today ? day.count : 0
        if (used >= limits.perAddressDay) return { status: 429, message: 'Too many questions today.', retryAfter: 3600 }
        const recent = (minutes.get(address) ?? []).filter((t) => now - t < 60_000)
        if (recent.length >= limits.perAddressMinute) {
          minutes.set(address, recent)
          return { status: 429, message: 'Too many questions. Please wait a minute.', retryAfter: 60 }
        }
        recent.push(now)
        minutes.set(address, recent)
        days.set(address, { day: today, count: used + 1 })
      }
      hour.count++
      return null
    },
    /** For tests. */
    sizes: () => ({ minutes: minutes.size, days: days.size, hour: hour.count }),
  }
}

// --- Answer cache -------------------------------------------------------------------------------------------------

/**
 * An answer cache that is good only while the search index it was written from is the current one, so a cached answer
 * never links to a page the results no longer list. Oldest entries go first.
 */
export function createAnswerCache<V>(max = 300) {
  const answers = new Map<string, { index: unknown; value: V }>()
  return {
    get(key: string, index: unknown): V | undefined {
      const hit = answers.get(key)
      return hit && hit.index === index ? hit.value : undefined
    },
    set(key: string, index: unknown, value: V) {
      answers.delete(key)
      if (answers.size >= max) answers.delete(answers.keys().next().value!)
      answers.set(key, { index, value })
    },
    size: () => answers.size,
  }
}

// --- Contact details the records do not contain -----------------------------------------------------------------

const CONTACT =
  /https?:\/\/\S+|\bwww\.\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|gov|edu|io|co|us|info|biz|ny\.us)\b|\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/gi

/** True when the text carries a web address, email or phone number that does not appear in the records. */
export function inventsContact(text: string, records: string): boolean {
  const known = records.toLowerCase()
  const digits = records.replace(/\D+/g, ' ')
  return (text.match(CONTACT) ?? []).some((found) => {
    const f = found.toLowerCase().replace(/[.,;:)]+$/, '')
    if (/^\(?\d/.test(f)) return !digits.includes(f.replace(/\D+/g, ' ').trim())
    return !known.includes(f)
  })
}
