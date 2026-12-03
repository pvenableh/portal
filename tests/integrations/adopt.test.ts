import { describe, expect, it } from 'vitest'
import { finishEvents } from '../../server/utils/integrations/normalise'
import type { StoredEvent } from '../../server/utils/integrations/store'
import { eventFields, planSync, syncIntegration } from '../../server/utils/integrations/sync'
import type { IntegrationEvent, IntegrationProvider } from '../../server/utils/integrations/types'
import { NOW, UUID, memoryStore, row } from './helpers'

// First-import safety (M5): the old import's rows are adopted, not duplicated; every field fits its live column.

const CONN = UUID(1)
const today = '2026-12-03'

function event(key: string, over: Partial<IntegrationEvent> = {}): IntegrationEvent {
  return {
    foreignKey: key,
    title: `Event ${key}`,
    date: '2027-03-10',
    time: '18:00:00',
    start: '2027-03-10T18:00:00',
    end: null,
    description: '<p>From the feed</p>',
    location: 'Main St',
    admission: null,
    link: null,
    registrationUrl: null,
    contact: null,
    contactEmail: null,
    ...over,
  }
}

function legacy(id: number, key: string, over: Partial<StoredEvent> = {}): StoredEvent & { partner: number } {
  return {
    id,
    source_integration: null,
    status: 'published',
    foreign_key: key,
    title: `Event ${key}`,
    date: '2027-03-10',
    time: '18:00:00',
    description: '<p>stored long ago</p>',
    location: null,
    admission: null,
    link: null,
    registration_url: null,
    contact: null,
    contact_email: null,
    partner: 9,
    ...over,
  }
}

const feed = (events: IntegrationEvent[]) => ({ events, truncated: false })

describe('adopting the old import’s rows', () => {
  it('adopts a draft or in-review row: links it, takes the feed’s fields, keeps its status', () => {
    const plan = planSync(
      CONN,
      [legacy(1, 'a', { status: 'draft' }), legacy(2, 'b', { status: 'in_review' })],
      feed([event('a'), event('b')]),
      today,
    )
    expect(plan.create).toEqual([])
    expect(plan.adopted).toEqual([1, 2])
    expect(plan.update).toEqual([
      { id: 1, patch: expect.objectContaining({ status: 'draft', source_integration: CONN, location: 'Main St' }) },
      { id: 2, patch: expect.objectContaining({ status: 'in_review', source_integration: CONN }) },
    ])
  })

  it('leaves a live or deleted row exactly as it is while title, date and time match (no write, no duplicate)', () => {
    const plan = planSync(
      CONN,
      [legacy(1, 'a'), legacy(2, 'b', { status: 'deleted' })],
      feed([event('a'), event('b')]),
      today,
    )
    expect(plan).toMatchObject({ create: [], update: [], retire: [], adopted: [], unchanged: 2 })
  })

  it('adopts a live row the first time it changes upstream, through review', () => {
    const plan = planSync(CONN, [legacy(1, 'a')], feed([event('a', { time: '19:00:00' })]), today)
    expect(plan.adopted).toEqual([1])
    expect(plan.update[0]!.patch).toMatchObject({ status: 'in_review', source_integration: CONN, time: '19:00:00' })
  })

  it('when several rows match, picks the connection’s own, then one not deleted, then the oldest; leaves the rest', () => {
    const own = planSync(
      CONN,
      [legacy(1, 'a', { status: 'draft' }), legacy(5, 'a', { source_integration: CONN, status: 'in_review' })],
      feed([event('a')]),
      today,
    )
    expect(own.adopted).toEqual([])
    expect(own.update.map((u) => u.id)).toEqual([5])

    const live = planSync(
      CONN,
      [legacy(1, 'a', { status: 'deleted' }), legacy(7, 'a', { status: 'draft' }), legacy(3, 'a', { status: 'draft' })],
      feed([event('a')]),
      today,
    )
    expect(live.adopted).toEqual([3])
    expect(live.update.map((u) => u.id)).toEqual([3])
    expect(live.create).toEqual([])
  })

  it('never matches another connection’s rows, and never retires the old import’s rows', () => {
    const plan = planSync(
      CONN,
      [legacy(1, 'a', { source_integration: UUID(2) }), legacy(2, 'gone', { status: 'draft' })],
      feed([event('a')]),
      today,
    )
    expect(plan.create.map((c) => c.foreign_key)).toEqual(['a'])
    expect(plan.retire).toEqual([])
  })

  it('a full run with the mock store: one adopted, one left alone, one created, nothing duplicated', async () => {
    const m = memoryStore({
      rows: [row()],
      events: [
        legacy(1, 'a', { status: 'in_review' }),
        legacy(2, 'b'),
        legacy(3, 'x', { partner: 4, status: 'draft' }),
      ],
    })
    const provider: IntegrationProvider<any> = {
      id: 'ical',
      name: 'Fake',
      description: '',
      fields: [],
      needsSecret: false,
      config: { safeParse: (v: unknown) => ({ success: true, data: v }) } as any,
      test: async () => ({ ok: true, count: 0, sample: [], message: null }),
      fetchEvents: async () => feed([event('a'), event('b'), event('c'), event('x')]),
    } as any
    const result = await syncIntegration(row(), { store: m.store, providers: () => provider, now: () => NOW })
    expect(result).toMatchObject({ ok: true, created: 2, updated: 1, unchanged: 1 })
    const byKey = (k: string) => m.events.filter((e) => e.foreign_key === k)
    expect(byKey('a')).toEqual([expect.objectContaining({ id: 1, status: 'in_review', source_integration: CONN })])
    expect(byKey('b')).toEqual([expect.objectContaining({ id: 2, status: 'published', source_integration: null })])
    expect(byKey('c')).toHaveLength(1)
    // Another partner's row with the same key is not this connection's: a new row is made for partner 9.
    expect(byKey('x')).toHaveLength(2)
  })

  it('every write that sets in_review carries source_integration (the review email skips those)', () => {
    const plan = planSync(
      CONN,
      [legacy(1, 'a', { source_integration: CONN, status: 'deleted' }), legacy(2, 'b', { source_integration: CONN })],
      feed([event('a'), event('b', { title: 'Renamed' })]),
      today,
    )
    expect(plan.update).toHaveLength(2)
    for (const u of plan.update) expect(u.patch.source_integration).toBe(CONN)
  })
})

describe('column widths', () => {
  // docs/directus/dry-run/portal-integrations.txt: the live `events` columns.
  const WIDTHS = {
    title: 200,
    description: 2000,
    link: 200,
    registration_url: 255,
    contact: 255,
    contact_email: 255,
  } as const

  it('cuts every imported field to its column', () => {
    const long = 'x'.repeat(5000)
    const words = Array.from({ length: 2000 }, (_, i) => `word${i}`).join(' ')
    const { events } = finishEvents(
      [
        {
          foreignKey: `k-${long}`,
          title: words,
          date: '2027-04-02',
          time: '10:00:00',
          description: `<p>${words}</p>`,
          location: words,
          admission: words,
          link: `https://e.example/${'a'.repeat(190)}`,
          registrationUrl: `https://e.example/${'r'.repeat(300)}`,
          contact: words,
          contactEmail: `${'m'.repeat(300)}@e.example`,
        },
      ],
      NOW,
    )
    const fields = eventFields(events[0]!)
    for (const [key, max] of Object.entries(WIDTHS)) {
      const value = fields[key as keyof typeof WIDTHS]
      if (value !== null) expect(value.length, key).toBeLessThanOrEqual(max)
    }
    expect(fields.description).toMatch(/…<\/p>$/)
    expect(fields.link).toBeNull()
    expect(fields.registration_url).toBeNull()
    expect(fields.contact_email).toBeNull()
    expect(events[0]!.foreignKey.length).toBeLessThanOrEqual(255)
  })
})
