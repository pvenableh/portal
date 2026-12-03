import type { FeedDeps, FeedResponse } from '../../server/utils/integrations/feed'
import type { IntegrationRow, IntegrationStore, StoredEvent } from '../../server/utils/integrations/store'

// Nothing in tests/integrations reaches the network or Directus: feeds come from a fake transport, rows live in memory.

export const NOW = new Date('2027-03-01T15:00:00Z')
export const KEY = Buffer.alloc(32, 7)
export const UUID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

/** What the h3 and layer auto-imports the code under test reads at call time are replaced with. */
export function stubGlobals() {
  const g = globalThis as Record<string, unknown>
  g.createError = (o: { statusCode: number; message?: string }) => Object.assign(new Error(o.message ?? ''), o)
  const calls: string[] = []
  g.enforceRateLimit = async (_event: unknown, key: string) => {
    calls.push(key)
  }
  return { rateLimitCalls: calls }
}

export function response(
  status: number,
  body: string | Uint8Array[],
  headers: Record<string, string> = {},
): FeedResponse {
  const chunks = typeof body === 'string' ? [new TextEncoder().encode(body)] : body
  return {
    status,
    headers,
    body: (async function* () {
      for (const chunk of chunks) yield chunk
    })(),
    close() {},
  }
}

/** A feed that answers every request with `reply`, on a public address. Records what was asked. */
export function fakeFeed(reply: (url: URL, headers: Record<string, string>) => FeedResponse | Promise<FeedResponse>) {
  const requests: { url: string; headers: Record<string, string>; address: string }[] = []
  const deps: FeedDeps = {
    lookup: async () => [{ address: '93.184.216.34', family: 4 }],
    transport: async (url, address, init) => {
      requests.push({ url: url.toString(), headers: init.headers, address: address.address })
      return reply(url, init.headers)
    },
  }
  return { deps, requests }
}

export function row(over: Partial<IntegrationRow> = {}): IntegrationRow {
  return {
    id: UUID(1),
    partner: 9,
    provider: 'ical',
    label: null,
    config: { url: 'https://calendar.example.org/events.ics' },
    secret: null,
    status: 'active',
    last_sync_at: null,
    last_sync_count: null,
    last_error: null,
    failures: 0,
    created_by: UUID(900),
    ...over,
  }
}

export function memoryStore(seed: { rows?: IntegrationRow[]; events?: (StoredEvent & { partner?: number })[] } = {}) {
  const rows = new Map((seed.rows ?? []).map((r) => [r.id, { ...r }]))
  const events: Record<string, any>[] = (seed.events ?? []).map((e) => ({ ...e }))
  const roles = new Map<string, 'owner' | 'editor'>()
  const log: { partner: number; by: string; note: string }[] = []
  const refuse = {
    createEvent: (_row: Record<string, unknown>) => false,
    updateEvent: (_id: number, _patch: Record<string, unknown>) => false,
  }
  let nextRow = 100
  let nextEvent = 1000
  const store: IntegrationStore = {
    async list({ partner, status }) {
      return [...rows.values()].filter(
        (r) => (partner === undefined || r.partner === partner) && (!status || r.status === status),
      )
    },
    async get(id) {
      const found = rows.get(id)
      return found ? { ...found } : undefined
    },
    async create(input) {
      const created = { ...input, id: UUID(nextRow++) }
      rows.set(created.id, created)
      return { ...created }
    },
    async update(id, patch) {
      rows.set(id, { ...rows.get(id)!, ...patch })
    },
    async remove(id) {
      rows.delete(id)
      // What Directus does: events.source_integration is ON DELETE SET NULL.
      for (const e of events) if (e.source_integration === id) e.source_integration = null
    },
    async events(integration, partner) {
      return events.filter(
        (e) =>
          e.source_integration === integration ||
          (e.source_integration == null && e.partner === partner && e.foreign_key != null),
      ) as StoredEvent[]
    },
    async createEvent(input) {
      if (refuse.createEvent(input)) throw new Error('Directus refused the row')
      events.push({ ...input, id: nextEvent++ })
    },
    async updateEvent(id, patch) {
      if (refuse.updateEvent(id, patch)) throw new Error('Directus refused the change')
      Object.assign(
        events.find((e) => e.id === id)!,
        patch,
      )
    },
    async memberRole(user, partner) {
      return roles.get(`${user}:${partner}`) ?? null
    },
    async partnerExists(partner) {
      return partner < 1000
    },
    async log(partner, by, note) {
      log.push({ partner, by, note })
    },
  }
  return { store, rows, events, roles, log, refuse }
}
