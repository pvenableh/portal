import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decryptSecret, encryptSecret, secretContext } from '../../server/utils/integrations/crypto'
import type { IntegrationDeps } from '../../server/utils/integrations/manage'
import { INTEGRATION_PROVIDERS } from '../../server/utils/integrations/providers'
import type { Actor } from '#shared/utils/manage'
import { KEY, NOW, UUID, fakeFeed, memoryStore, response, row, stubGlobals } from './helpers'

// The route logic behind /api/manage/partners/<id>/integrations, with an in-memory store and a fake feed. The route
// files themselves only call manageContext() and pass the params through.

const { rateLimitCalls } = stubGlobals()
const routes = await import('../../server/utils/integrations/manage')

const OWNER = UUID(901)
const EDITOR = UUID(902)
const STAFF = UUID(903)
const STRANGER = UUID(904)
const OTHER_OWNER = UUID(905)
const PARTNER = 9

function ctx(id: string, role: Actor['role'], partners: number[] = []) {
  return { event: {} as any, me: id, actor: { id, role, partners }, staff: role === 'moderator' || role === 'admin' }
}
const owner = ctx(OWNER, 'contributor', [PARTNER])
const editor = ctx(EDITOR, 'contributor', [PARTNER])
const staff = ctx(STAFF, 'moderator')
const stranger = ctx(STRANGER, 'member')
const otherOwner = ctx(OTHER_OWNER, 'contributor', [11])
/** A contributor of the partner whose partner_members row is gone (the actor came from an older read). */
const unlinked = ctx(UUID(906), 'contributor', [PARTNER])

const SECRET = 'cm-live-key-WXYZ9876'
const stored = () =>
  row({
    id: UUID(1),
    provider: 'chambermaster',
    config: { association: 2635 },
    secret: encryptSecret(SECRET, secretContext(PARTNER, 'chambermaster'), KEY),
    created_by: OWNER,
  })

let m: ReturnType<typeof memoryStore>
let deps: IntegrationDeps
let feed: ReturnType<typeof fakeFeed>

beforeEach(() => {
  m = memoryStore({ rows: [stored(), row({ id: UUID(2), partner: 11 })] })
  m.roles.set(`${OWNER}:${PARTNER}`, 'owner')
  m.roles.set(`${EDITOR}:${PARTNER}`, 'editor')
  m.roles.set(`${OTHER_OWNER}:11`, 'owner')
  feed = fakeFeed(() => response(200, '[]'))
  deps = {
    store: m.store,
    providers: (id) => (INTEGRATION_PROVIDERS as Record<string, any>)[id],
    feed: feed.deps,
    now: () => NOW,
    key: () => KEY,
  }
  rateLimitCalls.length = 0
})

const status = (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e) => e.statusCode ?? `not an HTTP error: ${e}`,
  )
const json = (v: unknown) => JSON.stringify(v)

describe('who may see connections', () => {
  it('owners and staff get settings and the key’s last four characters, never the key', async () => {
    for (const who of [owner, staff]) {
      const list = await routes.listIntegrations(who, PARTNER, deps)
      expect(list).toMatchObject({ partner: PARTNER, canManage: true, secretsReady: true })
      expect(list.providers.map((p) => p.id)).toEqual(['chambermaster', 'ical'])
      expect(list.items).toEqual([
        expect.objectContaining({
          id: UUID(1),
          provider: 'chambermaster',
          config: { association: 2635 },
          hasSecret: true,
          secretLast4: '9876',
        }),
      ])
      expect(json(list)).not.toContain(SECRET)
      expect(json(list)).not.toContain(m.rows.get(UUID(1))!.secret!)
    }
  })

  it('editors see status only', async () => {
    const list = await routes.listIntegrations(editor, PARTNER, deps)
    expect(list).toMatchObject({ canManage: false, providers: [] })
    expect(list.items[0]).not.toHaveProperty('config')
    expect(list.items[0]).not.toHaveProperty('secretLast4')
    expect(list.items[0]).not.toHaveProperty('hasSecret')
    expect(list.items[0]).toMatchObject({ status: 'active', providerName: 'ChamberMaster / GrowthZone' })
  })

  it('anyone else gets 404', async () => {
    for (const who of [stranger, otherOwner, unlinked]) {
      expect(await status(routes.listIntegrations(who, PARTNER, deps))).toBe(404)
    }
  })

  it('says when keys can’t be stored', async () => {
    expect((await routes.listIntegrations(owner, PARTNER, { ...deps, key: () => null })).secretsReady).toBe(false)
    // An unreadable key hides the hint rather than failing the list.
    const list = await routes.listIntegrations(owner, PARTNER, { ...deps, key: () => Buffer.alloc(32, 1) })
    expect(list.items[0]!.secretLast4).toBeNull()
  })
})

describe('who may change connections', () => {
  const create = { provider: 'ical', config: { url: 'https://calendar.example.org/events.ics' } }

  it('editors get 403 and anyone else 404 on every write, and nothing changes', async () => {
    const before = json([...m.rows.values()])
    const writes = (who: ReturnType<typeof ctx>) => [
      routes.createIntegration(who, PARTNER, create, deps),
      routes.updateIntegration(who, PARTNER, UUID(1), { status: 'paused' }, deps),
      routes.deleteIntegration(who, PARTNER, UUID(1), deps),
      routes.testNewIntegration(who, PARTNER, create, deps),
      routes.testIntegration(who, PARTNER, UUID(1), deps),
      routes.syncIntegrationNow(who, PARTNER, UUID(1), deps),
    ]
    for (const p of writes(editor)) expect(await status(p)).toBe(403)
    for (const who of [stranger, otherOwner, unlinked]) for (const p of writes(who)) expect(await status(p)).toBe(404)
    expect(json([...m.rows.values()])).toBe(before)
    expect(feed.requests).toHaveLength(0)
    expect(m.log).toHaveLength(0)
  })

  it('a connection of another organization is 404, even for staff', async () => {
    expect(await status(routes.updateIntegration(staff, PARTNER, UUID(2), { status: 'paused' }, deps))).toBe(404)
    expect(await status(routes.deleteIntegration(owner, PARTNER, UUID(2), deps))).toBe(404)
    expect(await status(routes.testIntegration(owner, PARTNER, 'not-a-uuid', deps))).toBe(404)
  })

  it('owners and staff are rate limited per person', async () => {
    await routes.createIntegration(owner, PARTNER, create, deps)
    await routes.testIntegration(staff, PARTNER, UUID(1), deps)
    expect(rateLimitCalls).toEqual([`manage:integration:${OWNER}`, `manage:integrationRun:${STAFF}`])
  })
})

describe('creating', () => {
  it('stores the key encrypted, answers with the last four only, and logs it', async () => {
    const created = await routes.createIntegration(
      owner,
      PARTNER,
      {
        provider: 'chambermaster',
        label: ' Otsego chamber ',
        config: { association: '2928' },
        secret: ' new-secret-key-5555 ',
      },
      deps,
    )
    expect(created).toMatchObject({
      provider: 'chambermaster',
      label: 'Otsego chamber',
      config: { association: 2928 },
      secretLast4: '5555',
      status: 'active',
    })
    expect(json(created)).not.toContain('new-secret-key')
    const saved = m.rows.get(created.id)!
    expect(saved.secret).not.toContain('new-secret-key')
    expect(decryptSecret(saved.secret!, secretContext(PARTNER, 'chambermaster'), KEY)).toBe('new-secret-key-5555')
    expect(saved).toMatchObject({ partner: PARTNER, created_by: OWNER, failures: 0 })
    expect(saved).not.toHaveProperty('auto_publish')
    expect(m.log).toEqual([
      { partner: PARTNER, by: OWNER, note: 'Connection added: ChamberMaster / GrowthZone “Otsego chamber”' },
    ])
    expect(json(m.log)).not.toContain('new-secret-key')
  })

  it('refuses to save a key without NUXT_INTEGRATIONS_KEY, and saves nothing', async () => {
    const err = await routes
      .createIntegration(
        owner,
        PARTNER,
        { provider: 'chambermaster', config: { association: 1 }, secret: 'k-123456789012' },
        { ...deps, key: () => null },
      )
      .catch((e) => e)
    expect(err.statusCode).toBe(503)
    expect(err.message).toMatch(/NUXT_INTEGRATIONS_KEY/)
    expect(m.rows.size).toBe(2)
    // A calendar feed has no key, so it still works.
    expect(
      (
        await routes.createIntegration(
          owner,
          PARTNER,
          { provider: 'ical', config: { url: 'https://cal.example.org/a.ics' } },
          { ...deps, key: () => null },
        )
      ).status,
    ).toBe('active')
  })

  it('validates every input with zod', async () => {
    const bad = [
      {},
      { provider: 'eventbrite', config: {} },
      { provider: 'ical', config: { url: 'http://cal.example.org/a.ics' } },
      { provider: 'ical', config: { url: 'https://10.0.0.1/a.ics' } },
      { provider: 'ical', config: { url: 'https://cal.example.org/a.ics' }, secret: 'not-for-ical' },
      { provider: 'chambermaster', config: { association: 'abc' }, secret: 'k' },
      { provider: 'chambermaster', config: { association: 5 } },
      { provider: 'ical', label: 'x'.repeat(81), config: { url: 'https://cal.example.org/a.ics' } },
      'not an object',
    ]
    for (const body of bad)
      expect(await status(routes.createIntegration(owner, PARTNER, body, deps)), json(body)).toBe(400)
    expect(m.rows.size).toBe(2)
  })

  it('refuses a second connection to the same feed', async () => {
    expect(
      await status(
        routes.createIntegration(
          owner,
          PARTNER,
          { provider: 'chambermaster', config: { association: 2635 }, secret: 'k-123456789012' },
          deps,
        ),
      ),
    ).toBe(409)
  })
})

describe('changing', () => {
  it('pauses and resumes, and a resume clears the failures', async () => {
    m.rows.set(UUID(1), { ...stored(), status: 'error', failures: 3, last_error: 'x' })
    const paused = await routes.updateIntegration(owner, PARTNER, UUID(1), { status: 'paused' }, deps)
    expect(paused.status).toBe('paused')
    const resumed = await routes.updateIntegration(staff, PARTNER, UUID(1), { status: 'active' }, deps)
    expect(resumed).toMatchObject({ status: 'active', lastError: null })
    expect(m.rows.get(UUID(1))).toMatchObject({ status: 'active', failures: 0 })
    expect(m.log.map((l) => l.note)).toEqual([
      'Connection changed: ChamberMaster / GrowthZone (paused)',
      'Connection changed: ChamberMaster / GrowthZone (resumed)',
    ])
  })

  it('replaces the key, and never returns it', async () => {
    const updated = await routes.updateIntegration(owner, PARTNER, UUID(1), { secret: 'replacement-key-4321' }, deps)
    expect(updated.secretLast4).toBe('4321')
    expect(json(updated)).not.toContain('replacement')
    expect(decryptSecret(m.rows.get(UUID(1))!.secret!, secretContext(PARTNER, 'chambermaster'), KEY)).toBe(
      'replacement-key-4321',
    )
    expect(m.log.at(-1)!.note).toContain('key replaced')
    expect(json(m.log)).not.toContain('replacement')
  })

  it('refuses an empty change, the error status, and a key without NUXT_INTEGRATIONS_KEY', async () => {
    expect(await status(routes.updateIntegration(owner, PARTNER, UUID(1), {}, deps))).toBe(400)
    expect(await status(routes.updateIntegration(owner, PARTNER, UUID(1), { status: 'error' }, deps))).toBe(400)
    expect(
      await status(
        routes.updateIntegration(owner, PARTNER, UUID(1), { secret: 'k-123456789012' }, { ...deps, key: () => null }),
      ),
    ).toBe(503)
  })
})

describe('removing, testing, syncing', () => {
  const seedEvents = () => {
    const ev = (id: number, status: string, source: string | null = UUID(1)) => ({
      id,
      source_integration: source,
      partner: PARTNER,
      status,
      foreign_key: `fk${id}`,
      title: `Event ${id}`,
      date: '2027-03-10',
      time: null,
      description: null,
      location: null,
      admission: null,
      link: null,
      registration_url: null,
      contact: null,
      contact_email: null,
    })
    m.events.push(
      ev(1, 'draft'),
      ev(2, 'in_review'),
      ev(3, 'published'),
      ev(4, 'deleted'),
      ev(5, 'in_review', UUID(7)), // another connection's
      ev(6, 'in_review', null), // a hand-made event of the partner
    )
  }

  it('removes a connection: unapproved events withdrawn, live ones kept as ordinary events, logged', async () => {
    seedEvents()
    expect(await routes.deleteIntegration(owner, PARTNER, UUID(1), deps)).toEqual({
      id: UUID(1),
      removed: true,
      retired: 2,
      kept: 1,
    })
    expect(m.rows.has(UUID(1))).toBe(false)
    expect(m.events.map((e) => [e.id, e.status, e.source_integration])).toEqual([
      [1, 'deleted', null],
      [2, 'deleted', null],
      [3, 'published', null],
      [4, 'deleted', null],
      [5, 'in_review', UUID(7)],
      [6, 'in_review', null],
    ])
    expect(m.log.at(-1)!.note).toBe(
      'Connection removed: ChamberMaster / GrowthZone (2 unapproved events withdrawn, 1 live kept)',
    )
  })

  it('keeps the connection when an unapproved event can’t be withdrawn', async () => {
    seedEvents()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    m.refuse.updateEvent = (id) => id === 2
    expect(await status(routes.deleteIntegration(owner, PARTNER, UUID(1), deps))).toBe(502)
    expect(m.rows.has(UUID(1))).toBe(true)
    expect(m.events.find((e) => e.id === 2)).toMatchObject({ status: 'in_review', source_integration: UUID(1) })
    expect(m.log).toHaveLength(0)
  })

  it('tests a saved connection with its stored key, and stores nothing', async () => {
    const result = await routes.testIntegration(owner, PARTNER, UUID(1), deps)
    expect(result).toEqual({ ok: true, count: 0, sample: [], message: null })
    expect(feed.requests[0]!.headers['X-ApiKey']).toBe(SECRET)
    expect(m.events).toHaveLength(0)
  })

  it('tests an unsaved connection', async () => {
    const result = await routes.testNewIntegration(
      owner,
      PARTNER,
      { provider: 'chambermaster', config: { association: 1313 }, secret: 'trial-key-000000' },
      deps,
    )
    expect(result.ok).toBe(true)
    expect(feed.requests[0]!.url).toContain('associations(1313)')
    expect(m.rows.size).toBe(2)
  })

  it('syncs now, refuses a paused connection, and logs the outcome', async () => {
    feed = fakeFeed(() =>
      response(200, JSON.stringify([{ Id: 1, Status: 2, EventName: 'Mixer', StartTime: '2027-03-20T17:00:00' }])),
    )
    const result = await routes.syncIntegrationNow(owner, PARTNER, UUID(1), { ...deps, feed: feed.deps })
    expect(result).toMatchObject({ ok: true, created: 1 })
    expect(m.events[0]).toMatchObject({ title: 'Mixer', status: 'in_review', partner: PARTNER })
    expect(m.log.at(-1)!.note).toBe('Connection synced: ChamberMaster / GrowthZone: 1 new, 0 updated, 0 retired')

    m.rows.set(UUID(1), { ...stored(), status: 'paused' })
    expect(await status(routes.syncIntegrationNow(owner, PARTNER, UUID(1), deps))).toBe(409)
  })
})

describe('the private sync route', () => {
  it('needs the shared secret, and is a 404 without it', async () => {
    vi.resetModules()
    const g = globalThis as Record<string, unknown>
    const headers: Record<string, string | undefined> = {}
    let synced = 0
    g.defineEventHandler = (fn: unknown) => fn
    g.setResponseHeader = () => {}
    g.getRequestHeader = (_e: unknown, name: string) => headers[name]
    vi.doMock('../../server/utils/integrations/store', () => ({ directusIntegrationStore: () => ({}) }))
    vi.doMock('../../server/utils/integrations/sync', () => ({
      syncAllIntegrations: async () => {
        synced++
        return { ran: 0, ok: 0, failed: 0, results: [] }
      },
    }))
    const handler = (await import('../../server/api/integrations/sync')).default as (e: unknown) => Promise<unknown>
    const call = () => status(handler({ method: 'POST' }))

    delete process.env.INTEGRATIONS_SYNC_SECRET
    delete process.env.CRON_SECRET
    expect(await call()).toBe(404)
    process.env.INTEGRATIONS_SYNC_SECRET = 'the-shared-secret'
    // Without the secret, or with a wrong one, the route looks absent.
    expect(await call()).toBe(404)
    headers['x-integrations-secret'] = 'wrong'
    expect(await call()).toBe(404)
    headers['x-integrations-secret'] = 'the-shared-secret'
    expect(await call()).toBe(200)
    delete headers['x-integrations-secret']
    headers.authorization = 'Bearer the-shared-secret'
    expect(await call()).toBe(200)
    expect(await status(handler({ method: 'DELETE' }))).toBe(405)
    expect(synced).toBe(2)
    delete process.env.INTEGRATIONS_SYNC_SECRET
    vi.doUnmock('../../server/utils/integrations/store')
    vi.doUnmock('../../server/utils/integrations/sync')
  })
})
