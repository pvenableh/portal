import { describe, expect, it, vi } from 'vitest'
import { encryptSecret, secretContext } from '../../server/utils/integrations/crypto'
import { FeedError } from '../../server/utils/integrations/feed'
import type { StoredEvent } from '../../server/utils/integrations/store'
import { fitDescription, planSync, syncAllIntegrations, syncIntegration } from '../../server/utils/integrations/sync'
import type { IntegrationEvent, IntegrationProvider } from '../../server/utils/integrations/types'
import { KEY, NOW, UUID, memoryStore, row } from './helpers'

const CONN = UUID(1)

function event(key: string, over: Partial<IntegrationEvent> = {}): IntegrationEvent {
  return {
    foreignKey: key,
    title: `Event ${key}`,
    date: '2027-03-10',
    time: '18:00:00',
    start: '2027-03-10T18:00:00',
    end: null,
    description: null,
    location: null,
    admission: null,
    link: null,
    registrationUrl: null,
    contact: null,
    contactEmail: null,
    ...over,
  }
}

function stored(
  id: number,
  key: string,
  over: Partial<StoredEvent> & { partner?: number } = {},
): StoredEvent & { partner: number } {
  return {
    id,
    source_integration: CONN,
    status: 'in_review',
    foreign_key: key,
    title: `Event ${key}`,
    date: '2027-03-10',
    time: '18:00:00',
    description: null,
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

/** A provider whose feed is whatever the test says, or an error. */
function provider(feed: () => IntegrationEvent[] | Error, needsSecret = false): IntegrationProvider<any> {
  return {
    id: 'ical',
    name: 'Fake',
    description: '',
    fields: [],
    needsSecret,
    config: { safeParse: (v: unknown) => ({ success: true, data: v }) } as any,
    sourceKey: () => 'fake',
    test: async () => ({ ok: true, count: 0, sample: [], message: null }),
    fetchEvents: vi.fn(async () => {
      const result = feed()
      if (result instanceof Error) throw result
      return { events: result, truncated: false }
    }),
  }
}

describe('planning a sync', () => {
  const today = '2027-03-01'

  it('creates new events, leaves unchanged ones alone, updates changed ones back into review', () => {
    const plan = planSync(
      CONN,
      [stored(1, 'same', { status: 'published' }), stored(2, 'moved', { status: 'published' })],
      { events: [event('same'), event('moved', { date: '2027-03-12' }), event('new')], truncated: false },
      today,
    )
    expect(plan.create.map((c) => c.foreign_key)).toEqual(['new'])
    expect(plan.update).toEqual([
      expect.objectContaining({ id: 2, patch: expect.objectContaining({ date: '2027-03-12', status: 'in_review' }) }),
    ])
    expect(plan.unchanged).toBe(1)
    expect(plan.retire).toEqual([])
  })

  it('treats "18:00" and "18:00:00", null and "" as the same', () => {
    const plan = planSync(
      CONN,
      [stored(1, 'a', { time: '18:00', location: '' })],
      { events: [event('a')], truncated: false },
      today,
    )
    expect(plan.unchanged).toBe(1)
  })

  it('retires upcoming events gone upstream, never past ones or already retired ones', () => {
    const plan = planSync(
      CONN,
      [
        stored(1, 'gone'),
        stored(2, 'gone-past', { date: '2027-02-01' }),
        stored(3, 'gone-already', { status: 'deleted' }),
        stored(4, 'kept'),
      ],
      { events: [event('kept')], truncated: false },
      today,
    )
    expect(plan.retire).toEqual([1])
  })

  it('retires nothing when the feed was cut at the cap', () => {
    const plan = planSync(CONN, [stored(1, 'gone')], { events: [], truncated: true }, today)
    expect(plan.retire).toEqual([])
  })

  it('brings a retired event back into review when it returns', () => {
    const plan = planSync(
      CONN,
      [stored(1, 'back', { status: 'deleted' })],
      { events: [event('back')], truncated: false },
      today,
    )
    expect(plan.update).toEqual([
      expect.objectContaining({ id: 1, patch: expect.objectContaining({ status: 'in_review' }) }),
    ])
  })

  it('never touches another connection’s events', () => {
    const other = UUID(2)
    const plan = planSync(
      CONN,
      [stored(1, 'a', { source_integration: other }), stored(2, 'b', { source_integration: other })],
      { events: [event('a')], truncated: false },
      today,
    )
    expect(plan.create.map((c) => c.foreign_key)).toEqual(['a'])
    expect(plan.retire).toEqual([])
  })

  it('matches the old import’s unlinked rows by key: left alone while title and date match, linked when they change, never retired', () => {
    const plan = planSync(
      CONN,
      [
        stored(1, 'old-same', { source_integration: null, status: 'published', description: '<p>stored long ago</p>' }),
        stored(2, 'old-moved', { source_integration: null, status: 'published' }),
        stored(3, 'old-gone', { source_integration: null, status: 'published' }),
      ],
      { events: [event('old-same'), event('old-moved', { title: 'Renamed' })], truncated: false },
      today,
    )
    expect(plan.create).toEqual([])
    expect(plan.unchanged).toBe(1)
    expect(plan.update).toEqual([
      expect.objectContaining({
        id: 2,
        patch: expect.objectContaining({ title: 'Renamed', source_integration: CONN, status: 'in_review' }),
      }),
    ])
    expect(plan.retire).toEqual([])
  })

  it('cleans descriptions and fits them, and links, to the live columns', () => {
    const [created] = planSync(
      CONN,
      [],
      {
        events: [
          event('a', {
            description: '<p onclick="x()">Hi <script>alert(1)</script><b>there</b></p>',
            link: `https://e.example/${'x'.repeat(300)}`,
            registrationUrl: 'https://e.example/r',
          }),
        ],
        truncated: false,
      },
      today,
    ).create
    expect(created!.description).toBe('<p>Hi <b>there</b></p>')
    expect(created!.link).toBeNull()
    expect(created!.registration_url).toBe('https://e.example/r')

    const long = fitDescription(
      Array.from({ length: 60 }, (_, i) => `<p>Paragraph ${i} ${'word '.repeat(20)}</p>`).join(''),
    )!
    expect(long.length).toBeLessThanOrEqual(2000)
    expect(long).toMatch(/…<\/p>$/)
  })
})

describe('running a sync', () => {
  it('writes new events as in review, for the partner, in the connector’s name, and records the result', async () => {
    const m = memoryStore({ rows: [row({ failures: 1, last_error: 'old' })] })
    const result = await syncIntegration(row({ failures: 1 }), {
      store: m.store,
      providers: () => provider(() => [event('a'), event('b')]),
      now: () => NOW,
    })
    expect(result).toMatchObject({
      ok: true,
      fetched: 2,
      created: 2,
      updated: 0,
      retired: 0,
      status: 'active',
      error: null,
    })
    expect(m.events).toHaveLength(2)
    for (const e of m.events) {
      expect(e).toMatchObject({ status: 'in_review', partner: 9, source_integration: CONN, submitted_by: UUID(900) })
      expect(e.url).toMatch(/^event-[ab]-[a-z0-9]+$/)
      expect(e).not.toHaveProperty('auto_publish')
    }
    expect(m.rows.get(CONN)).toMatchObject({
      last_sync_at: NOW.toISOString(),
      last_sync_count: 2,
      last_error: null,
      failures: 0,
    })
  })

  it('never writes published', async () => {
    const m = memoryStore({ rows: [row()], events: [stored(1, 'a', { status: 'published', title: 'Before' })] })
    await syncIntegration(row(), {
      store: m.store,
      providers: () => provider(() => [event('a'), event('b')]),
      now: () => NOW,
    })
    expect(m.events.every((e) => e.status !== 'published' || e.title === 'Before')).toBe(true)
    expect(m.events.find((e) => e.id === 1)!.status).toBe('in_review')
  })

  it('is idempotent: a second run with the same feed writes nothing', async () => {
    const m = memoryStore({ rows: [row()] })
    const deps = { store: m.store, providers: () => provider(() => [event('a'), event('b')]), now: () => NOW }
    await syncIntegration(row(), deps)
    const updateEvent = vi.spyOn(m.store, 'updateEvent')
    const createEvent = vi.spyOn(m.store, 'createEvent')
    const second = await syncIntegration(row(), deps)
    expect(second).toMatchObject({ ok: true, created: 0, updated: 0, retired: 0, unchanged: 2 })
    expect(updateEvent).not.toHaveBeenCalled()
    expect(createEvent).not.toHaveBeenCalled()
  })

  it('decrypts the stored key for a provider that needs one', async () => {
    const r = row({
      provider: 'chambermaster',
      secret: encryptSecret('the-real-key-1234', secretContext(9, 'chambermaster'), KEY),
    })
    const p = provider(() => [], true)
    const m = memoryStore({ rows: [r] })
    expect((await syncIntegration(r, { store: m.store, providers: () => p, key: KEY, now: () => NOW })).ok).toBe(true)
    expect(p.fetchEvents).toHaveBeenCalledWith(
      { url: 'https://calendar.example.org/events.ics' },
      'the-real-key-1234',
      expect.anything(),
    )

    const noKey = await syncIntegration(r, { store: m.store, providers: () => p, key: null, now: () => NOW })
    expect(noKey).toMatchObject({ ok: false, error: expect.stringMatching(/NUXT_INTEGRATIONS_KEY/) })
  })

  it('counts failures in a row and stops at three; a good run resets them', async () => {
    const m = memoryStore({ rows: [row()] })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const failing = {
      store: m.store,
      providers: () => provider(() => new FeedError('http', 'The feed answered with an error (500).')),
      now: () => NOW,
    }
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await syncIntegration(m.rows.get(CONN)!, failing)).status)
    expect(statuses).toEqual(['active', 'active', 'error'])
    expect(m.rows.get(CONN)).toMatchObject({
      status: 'error',
      failures: 3,
      last_error: 'The feed answered with an error (500).',
    })
    // Nothing logged names the feed.
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/calendar\.example/)

    const ok = await syncIntegration(m.rows.get(CONN)!, { ...failing, providers: () => provider(() => []) })
    expect(ok.status).toBe('active')
    expect(m.rows.get(CONN)).toMatchObject({ status: 'active', failures: 0, last_error: null })
    warn.mockRestore()
  })

  it('does not record a thrown error’s own text', async () => {
    const m = memoryStore({ rows: [row()] })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await syncIntegration(row(), {
      store: m.store,
      providers: () => provider(() => new Error('GET https://calendar.example.org/private-token.ics failed')),
      now: () => NOW,
    })
    expect(result.error).toBe('The feed couldn’t be read.')
    expect(m.rows.get(CONN)!.last_error).toBe('The feed couldn’t be read.')
  })

  it('fails the run, but keeps the rest, when Directus refuses one event', async () => {
    const m = memoryStore({ rows: [row()] })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    m.refuse.createEvent = (r) => r.foreign_key === 'bad'
    const result = await syncIntegration(row(), {
      store: m.store,
      providers: () => provider(() => [event('a'), event('bad'), event('c')]),
      now: () => NOW,
    })
    expect(result).toMatchObject({ ok: false, created: 2, error: '1 event couldn’t be saved.' })
    expect(m.events.map((e) => e.foreign_key)).toEqual(['a', 'c'])
  })

  it('isolates failures: one broken feed never stops the others, paused and error rows are skipped', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const rows = [
      row({ id: UUID(1), config: { url: 'https://one.example/a.ics' } }),
      row({ id: UUID(2), config: { url: 'https://broken.example/a.ics' } }),
      row({ id: UUID(3), config: { url: 'https://three.example/a.ics' } }),
      row({ id: UUID(4), status: 'paused' }),
      row({ id: UUID(5), status: 'error' }),
    ]
    const m = memoryStore({ rows })
    const providers = () => provider(() => [event('x')])
    const byConfig: IntegrationProvider<any> = {
      ...providers(),
      fetchEvents: vi.fn(async (config: { url: string }) => {
        if (config.url.includes('broken')) throw new FeedError('timeout', 'The feed took too long to answer.')
        return { events: [event('x')], truncated: false }
      }),
    }
    const summary = await syncAllIntegrations({ store: m.store, providers: () => byConfig, now: () => NOW })
    expect(summary).toMatchObject({ ran: 3, ok: 2, failed: 1 })
    expect(summary.results.find((r) => r.id === UUID(2))).toMatchObject({
      ok: false,
      error: 'The feed took too long to answer.',
    })
    expect(byConfig.fetchEvents).toHaveBeenCalledTimes(3)
    expect(m.events.map((e) => e.source_integration).sort()).toEqual([UUID(1), UUID(3)])
  })

  it('refuses a connection whose creator is gone, or whose provider is unknown', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const m = memoryStore({ rows: [row()] })
    expect(
      (
        await syncIntegration(row({ created_by: null }), {
          store: m.store,
          providers: () => provider(() => []),
          now: () => NOW,
        })
      ).error,
    ).toMatch(/account that made this connection/)
    expect((await syncIntegration(row({ provider: 'eventbrite' }), { store: m.store, now: () => NOW })).error).toMatch(
      /isn’t supported/,
    )
  })
})
