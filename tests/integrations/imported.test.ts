import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Actor } from '#shared/utils/manage'

// Imported events are read-only in /manage: the submitter routes (server/utils/manageItems.ts) refuse every change for
// everyone, staff review (server/utils/manageReview.ts) still works, and the item and list shapes say where an event
// came from. Everything runs against an in-memory Directus: a client whose request() takes the SDK's commands
// ({ path, method, params, body }) and answers from tables, so the real route code, ownership checks included, runs.

type Row = Record<string, any>
const tables: Record<string, Row[]> = {}
const writes: { method: string; path: string; body: Row }[] = []

function matches(row: Row, filter: Row | undefined): boolean {
  if (!filter) return true
  return Object.entries(filter).every(([key, cond]) => {
    if (key === '_and') return (cond as Row[]).every((f) => matches(row, f))
    if (key === '_or') return (cond as Row[]).some((f) => matches(row, f))
    const value = row[key]
    return Object.entries(cond as Row).every(([op, arg]) => {
      if (op === '_eq') return String(value) === String(arg)
      if (op === '_neq') return String(value) !== String(arg)
      if (op === '_in') return (arg as unknown[]).map(String).includes(String(value))
      if (op === '_null') return value == null
      if (op === '_nnull') return value != null
      throw new Error(`mock Directus: no ${op}`)
    })
  })
}

const client = {
  async request(command: () => { path: string; method: string; params?: Row; body?: string }) {
    const { path, method, params, body } = command()
    const [, , collection, id] = path.split('/')
    const table = (tables[collection!] ??= [])
    if (method === 'GET') return table.filter((r) => matches(r, params?.filter)).map((r) => ({ ...r }))
    const data = JSON.parse(body ?? '{}')
    writes.push({ method, path, body: data })
    if (method === 'PATCH') {
      const row = table.find((r) => String(r.id) === id)!
      // The Portal Server rule on events: every update carries a status, never `published`.
      Object.assign(row, data)
      return { id: row.id }
    }
    if (method === 'POST') {
      table.push({ id: table.length + 1000, ...data })
      return { id: table.length + 999 }
    }
    throw new Error(`mock Directus: ${method}`)
  },
}

const g = globalThis as Record<string, unknown>
g.createError = (o: { statusCode: number; message?: string }) => Object.assign(new Error(o.message ?? ''), o)
g.getDirectus = () => client
g.directusError = (err: any) => ({ status: err?.status, message: err?.message })
g.enforceRateLimit = async () => {}
g.resolveFileField = (value: unknown) => value
g.requireStaff = (ctx: { staff: boolean }) => {
  if (!ctx.staff) throw (g.createError as any)({ statusCode: 403, message: 'Only SO-TIER staff can do that.' })
}
const html = await import('../../server/utils/manageHtml')
Object.assign(g, html)
const manage = await import('../../server/utils/manage')
Object.assign(g, manage)
const items = await import('../../server/utils/manageItems')
const review = await import('../../server/utils/manageReview')

const PARTNER = 9
const CONN = '00000000-0000-4000-8000-000000000001'
const GONE_CONN = '00000000-0000-4000-8000-000000000002'
const SUBMITTER = '00000000-0000-4000-8000-000000000901' // made the connection; the sync submits in their name
const COLLEAGUE = '00000000-0000-4000-8000-000000000902'
const STAFF = '00000000-0000-4000-8000-000000000903'
const STRANGER = '00000000-0000-4000-8000-000000000904'

function ctx(me: string, role: Actor['role'], partners: number[] = []) {
  const staff = role === 'moderator' || role === 'admin'
  return {
    event: {} as any,
    me,
    user: client as any,
    role,
    actor: { id: me, role, partners },
    staff,
    admin: role === 'admin',
  }
}
const submitter = ctx(SUBMITTER, 'contributor', [PARTNER])
const colleague = ctx(COLLEAGUE, 'contributor', [PARTNER])
const linkedStaff = ctx(STAFF, 'moderator', [PARTNER])
const staffOnly = ctx(STAFF, 'moderator')
const stranger = ctx(STRANGER, 'contributor', [11])

const event = (id: number, over: Row = {}): Row => ({
  id,
  status: 'in_review',
  submitted_by: SUBMITTER,
  partner: PARTNER,
  title: `Event ${id}`,
  date: '2027-03-10',
  time: '18:00:00',
  description: '<p>From the feed.</p>',
  source_integration: CONN,
  created_on: `2027-03-0${id % 9}T10:00:00Z`,
  ...over,
})

const body = (status: string, title = 'Changed here') => ({ status, title, date: '2027-03-10', partner: PARTNER })

beforeEach(() => {
  for (const key of Object.keys(tables)) Reflect.deleteProperty(tables, key)
  writes.length = 0
  tables.events = [
    event(1, { status: 'in_review' }),
    event(2, { status: 'draft' }),
    event(3, { status: 'deleted' }),
    event(4, { status: 'published' }),
    event(5, { source_integration: null, title: 'Made by hand' }),
    event(6, { source_integration: GONE_CONN, title: 'Unreadable connection' }),
  ]
  tables.partner_integrations = [
    {
      id: CONN,
      partner: PARTNER,
      provider: 'chambermaster',
      label: 'Otsego chamber',
      config: { association: 2635 },
      secret: 'v1.ciphertext.never.shown',
    },
  ]
  tables.portal_reviews = []
})

const status = (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e) => e.statusCode ?? `not an HTTP error: ${e}`,
  )

describe('changing an imported event through /manage', () => {
  const attempts: [string, number, Row][] = [
    ['edit it', 1, body('in_review')],
    ['save it as a draft', 1, body('draft')],
    ['send it for review', 2, body('in_review', 'Event 2')],
    ['withdraw it', 1, body('deleted', 'Event 1')],
    ['reopen it', 3, body('draft', 'Event 3')],
    ['edit a live one', 4, body('in_review')],
  ]

  it.each([
    ['its submitter (who made the connection)', submitter],
    ['a colleague at the organization', colleague],
    ['staff linked to the organization', linkedStaff],
  ])('is refused with 409 for %s, and nothing is written', async (_who, who) => {
    for (const [what, id, input] of attempts) {
      const err = await items.updateManageItem(who as any, 'event', id, input).catch((e) => e)
      expect(err?.statusCode, what).toBe(409)
      expect(err.message).toMatch(/imported .* Edit it where it came from/)
      expect(err.data).toEqual({ reason: 'imported' })
    }
    expect(writes).toEqual([])
    expect(tables.events!.map((e) => e.status)).toEqual([
      'in_review',
      'draft',
      'deleted',
      'published',
      'in_review',
      'in_review',
    ])
  })

  it('is refused even when the body is not valid', async () => {
    expect(await status(items.updateManageItem(colleague as any, 'event', 1, { nonsense: true }))).toBe(409)
  })

  it('answers 404, not 409, to someone who may not see it', async () => {
    for (const who of [stranger, staffOnly]) {
      expect(await status(items.updateManageItem(who as any, 'event', 1, body('in_review')))).toBe(404)
    }
    expect(writes).toEqual([])
  })

  it('still allows changes to the organization’s own events', async () => {
    expect(await items.updateManageItem(colleague as any, 'event', 5, body('draft', 'Renamed'))).toEqual({
      id: 5,
      status: 'draft',
    })
    expect(writes).toEqual([
      expect.objectContaining({
        method: 'PATCH',
        path: '/items/events/5',
        body: expect.objectContaining({ title: 'Renamed', status: 'draft' }),
      }),
    ])
  })

  it('becomes editable once its connection is gone (source_integration cleared)', async () => {
    tables.events![3]!.source_integration = null
    expect(await status(items.updateManageItem(colleague as any, 'event', 4, body('in_review')))).toBe(200)
  })
})

describe('staff review of an imported event', () => {
  it('approves, returns and unpublishes as for any submission', async () => {
    expect(await review.reviewAct(staffOnly as any, 'event', 1, { action: 'approve' })).toEqual({
      id: 1,
      status: 'published',
    })
    expect(await review.reviewAct(staffOnly as any, 'event', 1, { action: 'unpublish' })).toEqual({
      id: 1,
      status: 'draft',
    })
    tables.events![0]!.status = 'in_review'
    expect(
      await review.reviewAct(staffOnly as any, 'event', 1, { action: 'return', note: 'Wrong date upstream' }),
    ).toEqual({
      id: 1,
      status: 'draft',
    })
    expect(writes.filter((w) => w.path === '/items/events/1').map((w) => w.body)).toEqual([
      { status: 'published' },
      { status: 'draft' },
      { status: 'draft' },
    ])
    expect(tables.portal_reviews!.map((r) => r.action)).toEqual(['approved', 'unpublished', 'returned'])
  })

  it('stays staff only', async () => {
    expect(await status(review.reviewAct(colleague as any, 'event', 1, { action: 'approve' }))).toBe(403)
  })
})

describe('what the item and list say', () => {
  const source = { provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: 'Otsego chamber' }

  it('marks an imported item, with the connection’s provider and label only', async () => {
    const item = await items.readManageItem(colleague as any, 'event', 1)
    expect(item).toMatchObject({ id: 1, imported: true, importedFrom: source })
    const json = JSON.stringify(item)
    expect(json).not.toContain('ciphertext')
    expect(json).not.toContain('2635')
    expect(item.values).not.toHaveProperty('source_integration')
  })

  it('marks a hand-made item as not imported', async () => {
    expect(await items.readManageItem(colleague as any, 'event', 5)).toMatchObject({
      imported: false,
      importedFrom: null,
    })
  })

  it('still marks it imported when the connection can’t be read', async () => {
    expect(await items.readManageItem(colleague as any, 'event', 6)).toMatchObject({
      imported: true,
      importedFrom: null,
    })
  })

  it('marks the rows of a partner’s list and of one’s own list', async () => {
    const partnerList = await items.listManageItems(colleague as any, ['event'], PARTNER)
    const own = await items.listManageItems(submitter as any, ['event'], null)
    for (const list of [partnerList, own]) {
      const by = new Map(list.map((r) => [r.id, r]))
      expect([...by.keys()].sort()).toEqual([1, 2, 4, 5, 6])
      expect(by.get(1)).toMatchObject({ imported: true, importedFrom: source })
      expect(by.get(5)).toMatchObject({ imported: false, importedFrom: null })
      expect(by.get(6)).toMatchObject({ imported: true, importedFrom: null })
      expect(JSON.stringify(list)).not.toContain('ciphertext')
    }
  })

  it('reads the connections once per list, not once per row', async () => {
    const spy = vi.spyOn(client, 'request')
    await items.listManageItems(colleague as any, ['event'], PARTNER)
    const reads = spy.mock.calls.filter(([command]) => command().path === '/items/partner_integrations')
    expect(reads).toHaveLength(1)
    spy.mockRestore()
  })
})
