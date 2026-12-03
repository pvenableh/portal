import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { ManageContext } from '../../server/utils/manage'

// Batch approval (POST /api/manage/review/batch) against a mock Directus: the real single-item review code runs, so
// these check what the route really does. The moderator's client is the only one that changes a status; the server
// client only writes the review trail. Nitro's auto-imports are stubbed on globalThis with the real helpers.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const ME = '11111111-1111-4111-8111-111111111111'
const POD = '44444444-4444-4444-8444-444444444444'

interface Call {
  path: string
  method: string
  params?: Record<string, any>
  body?: string
}
type Row = { id: string | number; status: string }

let rows: Map<string, Map<string, Row>>
let userWrites: Call[]
let serverWrites: Call[]
let limitCalls: string[]
let limitMax: number
let refuse: Set<string>

const g = globalThis as Record<string, any>
g.createError = (o: { statusCode: number; message: string; data?: unknown }) => Object.assign(new Error(o.message), o)
g.isUuid = (v: unknown) => typeof v === 'string' && UUID.test(v)
g.directusError = (err: any) => ({ status: err?.status ?? err?.statusCode ?? 500, message: err?.message ?? '' })
g.enforceRateLimit = async (_event: unknown, key: string, max: number) => {
  limitCalls.push(key)
  if (limitCalls.length > Math.min(max, limitMax))
    throw g.createError({ statusCode: 429, message: 'Too many requests' })
}

// The moderator's own client: reads and status updates (the Portal Moderator policy). `refuse` makes Directus say 403.
const userClient = {
  async request(cmd: () => Call) {
    const c = cmd()
    const [, , collection, id] = c.path.split('/')
    const table = rows.get(collection!) ?? new Map()
    if (c.method === 'GET') {
      const want = String(c.params?.filter?.id?._eq)
      const row = table.get(want)
      return row ? [{ ...row }] : []
    }
    if (c.method === 'PATCH') {
      if (refuse.has(`${collection}:${id}`)) throw Object.assign(new Error('Forbidden'), { status: 403 })
      userWrites.push(c)
      table.get(id!)!.status = JSON.parse(c.body!).status
      return { id }
    }
    throw new Error(`unexpected ${c.method} ${c.path}`)
  },
}
// The Portal Server account: only the review trail is written here.
const serverClient = {
  async request(cmd: () => Call) {
    const c = cmd()
    if (c.method === 'POST' && c.path === '/items/portal_reviews') {
      serverWrites.push(c)
      return {}
    }
    throw new Error(`server client must not ${c.method} ${c.path}`)
  },
}
g.getDirectus = () => serverClient

let review: typeof import('../../server/utils/manageReview')
beforeAll(async () => {
  const manage = await import('../../server/utils/manage')
  for (const name of [
    'requireStaff',
    'manageLimit',
    'badInput',
    'userRows',
    'serverRows',
    'directusFailed',
    'logReview',
    'itemId',
  ])
    g[name] = (manage as Record<string, unknown>)[name]
  review = await import('../../server/utils/manageReview')
})

beforeEach(() => {
  rows = new Map([
    [
      'events',
      new Map<string, Row>([
        ['1', { id: 1, status: 'in_review' }],
        ['2', { id: 2, status: 'in_review' }],
        ['3', { id: 3, status: 'published' }],
        ['4', { id: 4, status: 'in_review' }],
      ]),
    ],
    ['podcast_episodes', new Map<string, Row>([[POD, { id: POD, status: 'in_review' }]])],
  ])
  userWrites = []
  serverWrites = []
  limitCalls = []
  limitMax = Infinity
  refuse = new Set()
})

const ctx = (staff = true) =>
  ({
    event: {},
    me: ME,
    user: userClient,
    staff,
    admin: false,
    role: staff ? 'moderator' : 'contributor',
  }) as unknown as ManageContext
const body = (items: { kind: string; id: string | number }[]) => ({ action: 'approve', items })

describe('batch approval', () => {
  it('is for staff only, and touches nothing otherwise', async () => {
    await expect(review.reviewBatch(ctx(false), body([{ kind: 'event', id: 1 }]))).rejects.toMatchObject({
      statusCode: 403,
    })
    expect(userWrites).toEqual([])
    expect(serverWrites).toEqual([])
    expect(limitCalls).toEqual([])
  })

  it('takes at most 50 items, at least one, approve only', async () => {
    const many = Array.from({ length: 51 }, (_, i) => ({ kind: 'event', id: i + 1 }))
    await expect(review.reviewBatch(ctx(), body(many))).rejects.toMatchObject({ statusCode: 400 })
    await expect(review.reviewBatch(ctx(), body([]))).rejects.toMatchObject({ statusCode: 400 })
    await expect(
      review.reviewBatch(ctx(), { action: 'return', items: [{ kind: 'event', id: 1 }] }),
    ).rejects.toMatchObject({ statusCode: 400 })
    await expect(review.reviewBatch(ctx(), body([{ kind: 'partner', id: 1 }]))).rejects.toMatchObject({
      statusCode: 400,
    })
    expect(userWrites).toEqual([])
    // 50 is fine (most of them don't exist: they fail one by one, they aren't refused as a whole).
    const fifty = await review.reviewBatch(ctx(), body(many.slice(0, 50)))
    expect(fifty.results).toHaveLength(50)
    expect(fifty.approved).toBe(3)
  })

  it('approves each item with the moderator’s token and writes one trail entry per item', async () => {
    const out = await review.reviewBatch(
      ctx(),
      body([
        { kind: 'event', id: 1 },
        { kind: 'podcast', id: POD },
        { kind: 'event', id: 1 },
      ]),
    )
    expect(out).toMatchObject({ approved: 2, failed: 0 })
    expect(userWrites.map((w) => [w.path, JSON.parse(w.body!)])).toEqual([
      ['/items/events/1', { status: 'published' }],
      [`/items/podcast_episodes/${POD}`, { status: 'published' }],
    ])
    const trail = serverWrites.map((w) => JSON.parse(w.body!))
    expect(trail).toEqual([
      { target_collection: 'events', target_item: '1', action: 'approved', note: null, by: ME },
      { target_collection: 'podcast_episodes', target_item: POD, action: 'approved', note: null, by: ME },
    ])
    // Each item counts against the review limit, under the moderator's own key.
    expect(limitCalls).toEqual([`manage:review:${ME}`, `manage:review:${ME}`])
  })

  it('reports a partial failure item by item and keeps going', async () => {
    refuse.add('events:4')
    const out = await review.reviewBatch(
      ctx(),
      body([
        { kind: 'event', id: 1 },
        { kind: 'event', id: 3 }, // already live
        { kind: 'event', id: 99 }, // gone
        { kind: 'event', id: 'abc' }, // not an event id
        { kind: 'event', id: 4 }, // Directus refuses
        { kind: 'event', id: 2 },
      ]),
    )
    expect(out.approved).toBe(2)
    expect(out.failed).toBe(4)
    expect(out.results.map((r) => [r.id, r.ok, r.code])).toEqual([
      [1, true, null],
      [3, false, 409],
      [99, false, 404],
      ['abc', false, 404],
      [4, false, 403],
      [2, true, null],
    ])
    expect(out.results.every((r) => r.ok || !!r.message)).toBe(true)
    expect(serverWrites).toHaveLength(2)
    expect(rows.get('events')!.get('3')!.status).toBe('published')
    expect(rows.get('events')!.get('4')!.status).toBe('in_review')
  })

  it('stops when the review limit runs out and says so for the rest', async () => {
    limitMax = 1
    const out = await review.reviewBatch(
      ctx(),
      body([
        { kind: 'event', id: 1 },
        { kind: 'event', id: 2 },
        { kind: 'event', id: 4 },
      ]),
    )
    expect(out.results.map((r) => [r.id, r.ok, r.code])).toEqual([
      [1, true, null],
      [2, false, 429],
      [4, false, 429],
    ])
    // The third item wasn't tried: the limit was asked twice, Directus written once.
    expect(limitCalls).toHaveLength(2)
    expect(userWrites).toHaveLength(1)
    expect(serverWrites).toHaveLength(1)
  })
})
