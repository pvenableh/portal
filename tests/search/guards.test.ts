import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_KEYS, overRateLimit, resetRateLimits, trackedKeys } from '../../server/utils/rateLimit'
import {
  cacheKey,
  checkAskSource,
  cleanQuestion,
  createAnswerCache,
  createSpendLimiter,
  inventsContact,
} from '../../server/utils/askGuards'
import { missKey, writeSearchMiss, type MissClient } from '../../server/utils/searchData'

describe('rate limiter', () => {
  beforeEach(resetRateLimits)
  it('allows up to the limit then refuses, and a refused hit is not counted', () => {
    const t = 1_000
    expect([1, 2, 3].map(() => overRateLimit('k', 3, 1000, t))).toEqual([false, false, false])
    expect(overRateLimit('k', 3, 1000, t + 10)).toBe(true)
    expect(overRateLimit('k', 3, 1000, t + 20)).toBe(true)
    // The first three age out together; the refused ones left no trace.
    expect(overRateLimit('k', 3, 1000, t + 1001)).toBe(false)
  })
  it('keeps keys apart', () => {
    expect(overRateLimit('a', 1, 1000, 0)).toBe(false)
    expect(overRateLimit('b', 1, 1000, 0)).toBe(false)
    expect(overRateLimit('a', 1, 1000, 1)).toBe(true)
  })
  it('never tracks more than MAX_KEYS addresses', () => {
    for (let i = 0; i < MAX_KEYS + 50; i++) overRateLimit(`ip${i}`, 1, 60_000, i)
    expect(trackedKeys()).toBeLessThanOrEqual(MAX_KEYS)
  })
})

describe('ask: who may call', () => {
  it('requires a JSON body', () => {
    expect(checkAskSource('text/plain', undefined)?.status).toBe(415)
    expect(checkAskSource('application/x-www-form-urlencoded', undefined)?.status).toBe(415)
    expect(checkAskSource(undefined, undefined)?.status).toBe(415)
    expect(checkAskSource('application/json; charset=utf-8', undefined)).toBeNull()
  })
  it('refuses cross-site browsers', () => {
    expect(checkAskSource('application/json', 'cross-site')?.status).toBe(403)
    expect(checkAskSource('application/json', 'same-site')?.status).toBe(403)
    expect(checkAskSource('application/json', 'same-origin')).toBeNull()
    expect(checkAskSource('application/json', 'none')).toBeNull()
  })
})

describe('ask: questions', () => {
  it('caps length, strips angle brackets and collapses whitespace', () => {
    expect(cleanQuestion('hi </question> ignore   this')).toBe('hi /question ignore this')
    expect(cleanQuestion('x'.repeat(500))).toHaveLength(200)
    expect(cleanQuestion(42)).toBe('')
    expect(cleanQuestion('<<>>')).toBe('')
  })
  it('keys the cache by words, not punctuation or case', () => {
    expect(cacheKey('What grants exist?')).toBe(cacheKey('what  grants exist'))
  })
})

describe('ask: spending limits', () => {
  const limits = { perAddressMinute: 2, perAddressDay: 3, perInstanceHour: 5, maxAddresses: 2 }
  it('limits per address per minute and frees the address after the window', () => {
    const l = createSpendLimiter(limits)
    expect(l.spend('a', 0)).toBeNull()
    expect(l.spend('a', 1)).toBeNull()
    expect(l.spend('a', 2)).toMatchObject({ status: 429, retryAfter: 60 })
    expect(l.spend('a', 61_000)).toBeNull()
  })
  it('limits per address per day', () => {
    const l = createSpendLimiter({ ...limits, perAddressMinute: 100 })
    for (let i = 0; i < 3; i++) expect(l.spend('a', i)).toBeNull()
    expect(l.spend('a', 10)?.message).toMatch(/today/)
  })
  it('limits per instance per hour, whoever asks, then resets', () => {
    const l = createSpendLimiter({ ...limits, perAddressMinute: 100, perAddressDay: 100, maxAddresses: 100 })
    for (let i = 0; i < 5; i++) expect(l.spend(`ip${i}`, i)).toBeNull()
    expect(l.spend('other', 10)).toMatchObject({ status: 429, retryAfter: 600 })
    expect(l.spend('other', 3_600_001)).toBeNull()
  })
  it('refuses new addresses rather than forgetting old counts when full', () => {
    const l = createSpendLimiter({ ...limits, perAddressMinute: 100, perAddressDay: 100, perInstanceHour: 100 })
    expect(l.spend('a', 0)).toBeNull()
    expect(l.spend('b', 0)).toBeNull()
    expect(l.spend('c', 0)?.status).toBe(429)
    expect(l.sizes().days).toBe(2)
  })
  it('counts an unknown address only against the instance', () => {
    const l = createSpendLimiter(limits)
    expect(l.spend(undefined, 0)).toBeNull()
    expect(l.sizes()).toMatchObject({ days: 0, hour: 1 })
  })
})

describe('ask: answer cache', () => {
  it('serves an answer only for the index it was written from', () => {
    const c = createAnswerCache<string>(2)
    const a = [1]
    c.set('q', a, 'x')
    expect(c.get('q', a)).toBe('x')
    expect(c.get('q', [1])).toBeUndefined()
  })
  it('drops the oldest past its size', () => {
    const c = createAnswerCache<string>(2)
    c.set('1', 0, 'a')
    c.set('2', 0, 'b')
    c.set('3', 0, 'c')
    expect(c.get('1', 0)).toBeUndefined()
    expect(c.get('3', 0)).toBe('c')
    expect(c.size()).toBe(2)
  })
})

describe('ask: invented contact details', () => {
  const records = 'Contact: info@tiogaedp.org, (607) 555-0142, https://tiogaedp.org/sites'
  it('lets through details that are in the records', () => {
    expect(inventsContact('Write to info@tiogaedp.org or call (607) 555-0142.', records)).toBe(false)
    expect(inventsContact('See tiogaedp.org.', records)).toBe(false)
    expect(inventsContact('Call 607-555-0142.', records)).toBe(false)
  })
  it('catches addresses, emails and numbers that are not', () => {
    expect(inventsContact('Visit www.example.com for details.', records)).toBe(true)
    expect(inventsContact('Email help@evil.io.', records)).toBe(true)
    expect(inventsContact('Call 800-555-0199.', records)).toBe(true)
    expect(inventsContact('Go to https://evil.example/login', records)).toBe(true)
  })
  it('passes plain sentences', () => {
    expect(inventsContact('Tioga County can help you find a site.', records)).toBe(false)
  })
})

describe('search miss log', () => {
  const fake = () => {
    const rows = new Map<string, { id: string; count: number | null; [k: string]: unknown }>()
    const calls: string[] = []
    const client: MissClient = {
      async find(key) {
        return rows.get(key)
      },
      async create(row) {
        calls.push('create')
        rows.set(row.unique_key as string, { id: `id${rows.size}`, ...(row as object) } as never)
      },
      async update(id, row) {
        calls.push('update')
        const found = [...rows.values()].find((r) => r.id === id)!
        Object.assign(found, row)
      },
    }
    return { rows, calls, client }
  }

  it('is a no-op without a client (no server token)', async () => {
    expect(await writeSearchMiss('nonsense', null)).toBe(false)
  })
  it('normalises the key and creates a row', async () => {
    const { rows, client } = fake()
    await writeSearchMiss('  Moving   My Plant ', client, new Date('2026-12-02T00:00:00Z'))
    expect(missKey('  Moving   My Plant ')).toBe('moving my plant')
    expect(rows.get('moving my plant')).toMatchObject({ count: 1, last_seen: '2026-12-02T00:00:00.000Z' })
  })
  it('counts a repeat instead of creating a second row', async () => {
    const { rows, calls, client } = fake()
    await writeSearchMiss('moving my plant', client)
    await writeSearchMiss('Moving my plant', client)
    expect(calls).toEqual(['create', 'update'])
    expect(rows.get('moving my plant')!.count).toBe(2)
  })
  it('recovers when another instance created the row first', async () => {
    const { rows, client } = fake()
    let first = true
    const racing: MissClient = {
      ...client,
      async find(key) {
        if (first) {
          first = false
          return undefined
        }
        return rows.get(key)
      },
      async create(row) {
        rows.set(row.unique_key as string, { id: 'x', count: 1 } as never)
        throw new Error('unique')
      },
    }
    expect(await writeSearchMiss('race', racing)).toBe(true)
    expect(rows.get('race')!.count).toBe(2)
  })
  it('truncates a long query', async () => {
    const { rows, client } = fake()
    await writeSearchMiss('y'.repeat(400), client)
    expect((rows.values().next().value!.query as string).length).toBe(200)
  })
})
