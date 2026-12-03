import { createItem, deleteItem, readItems, updateItem } from '@directus/sdk'
import type { IntegrationStatus } from '#shared/types/integrations'

// Everything the integrations code reads or writes in Directus, behind one small interface so the sync and the routes
// are tested against an in-memory copy (tests/integrations/). The real one is the Portal Server account: the only
// account that may read or write `partner_integrations` (scripts/directus/portal-integrations.mjs).

type Loose = any

/** A `partner_integrations` row. `secret` is ciphertext (crypto.ts) and never leaves the server. */
export interface IntegrationRow {
  id: string
  partner: number
  provider: string
  label: string | null
  config: Record<string, string | number> | null
  secret: string | null
  status: IntegrationStatus
  last_sync_at: string | null
  last_sync_count: number | null
  last_error: string | null
  /** Failed syncs in a row. */
  failures: number | null
  created_by: string | null
}

/** The fields of an imported `events` row the sync compares and writes. */
export interface StoredEvent {
  id: number
  /** The connection the row is linked to; null for a row an import from before connections existed left behind. */
  source_integration: string | null
  status: string | null
  foreign_key: string | null
  title: string | null
  date: string | null
  time: string | null
  description: string | null
  location: string | null
  admission: string | null
  link: string | null
  registration_url: string | null
  contact: string | null
  contact_email: string | null
}

export interface IntegrationStore {
  list(filter: { partner?: number; status?: IntegrationStatus }): Promise<IntegrationRow[]>
  get(id: string): Promise<IntegrationRow | undefined>
  create(row: Omit<IntegrationRow, 'id'>): Promise<IntegrationRow>
  update(id: string, patch: Partial<Omit<IntegrationRow, 'id'>>): Promise<void>
  remove(id: string): Promise<void>
  /**
   * Every event this connection imported, whatever its status, and the partner's events that carry a foreign key but
   * no connection (rows of the import that ran before connections existed), so a first sync matches them instead of
   * adding each one again.
   */
  events(integration: string, partner: number): Promise<StoredEvent[]>
  createEvent(row: Record<string, unknown>): Promise<void>
  updateEvent(id: number, patch: Record<string, unknown>): Promise<void>
  /** This person's active link to the partner, or null. */
  memberRole(user: string, partner: number): Promise<'owner' | 'editor' | null>
  partnerExists(partner: number): Promise<boolean>
  /** One line in the review trail (portal_reviews, on the partner), so the change shows in Activity. Never throws. */
  log(partner: number, by: string, note: string): Promise<void>
}

const ROW_FIELDS = [
  'id',
  'partner',
  'provider',
  'label',
  'config',
  'secret',
  'status',
  'last_sync_at',
  'last_sync_count',
  'last_error',
  'failures',
  'created_by',
]

const EVENT_FIELDS = [
  'id',
  'source_integration',
  'status',
  'foreign_key',
  'title',
  'date',
  'time',
  'description',
  'location',
  'admission',
  'link',
  'registration_url',
  'contact',
  'contact_email',
]

const COLLECTION = 'partner_integrations' as Loose

function toRow(raw: Loose): IntegrationRow {
  return {
    id: String(raw.id),
    partner: Number(raw.partner),
    provider: String(raw.provider ?? ''),
    label: raw.label ?? null,
    config: raw.config && typeof raw.config === 'object' ? raw.config : null,
    secret: raw.secret ?? null,
    status: raw.status === 'paused' || raw.status === 'error' ? raw.status : 'active',
    last_sync_at: raw.last_sync_at ?? null,
    last_sync_count: raw.last_sync_count ?? null,
    last_error: raw.last_error ?? null,
    failures: raw.failures ?? 0,
    created_by: raw.created_by ?? null,
  }
}

/** The store over Directus, as the Portal Server account. */
export function directusIntegrationStore(): IntegrationStore {
  const directus = () => getDirectus()
  // Directus's own error never reaches the browser: 403 and 502 in words, a busy Directus as 503 (directusFailed).
  const guard = async <T>(what: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run()
    } catch (err) {
      return directusFailed(err, what)
    }
  }
  const rows = async (collection: string, query: Record<string, unknown>) =>
    (await directus().request(readItems(collection as Loose, query as Loose))) as Loose[]
  return {
    async list({ partner, status }) {
      const filter: Record<string, unknown> = {}
      if (partner !== undefined) filter.partner = { _eq: partner }
      if (status) filter.status = { _eq: status }
      const found = await guard('read the connections', () =>
        rows('partner_integrations', { fields: ROW_FIELDS, filter, sort: ['date_created'], limit: 500 }),
      )
      return found.map(toRow)
    },
    async get(id) {
      const [row] = await guard('read the connection', () =>
        rows('partner_integrations', { fields: ROW_FIELDS, filter: { id: { _eq: id } }, limit: 1 }),
      )
      return row ? toRow(row) : undefined
    },
    async create(row) {
      const created = await guard('save the connection', () =>
        directus().request(createItem(COLLECTION, row as Loose, { fields: ROW_FIELDS } as Loose)),
      )
      return toRow(created)
    },
    async update(id, patch) {
      await guard('save the connection', () =>
        directus().request(updateItem(COLLECTION, id, patch as Loose, { fields: ['id'] } as Loose)),
      )
    },
    async remove(id) {
      await guard('remove the connection', () => directus().request(deleteItem(COLLECTION, id)))
    },
    async events(integration, partner) {
      return (await rows('events', {
        fields: EVENT_FIELDS,
        filter: {
          _or: [
            { source_integration: { _eq: integration } },
            {
              _and: [
                { source_integration: { _null: true } },
                { partner: { _eq: partner } },
                { foreign_key: { _nnull: true } },
              ],
            },
          ],
        },
        limit: -1,
      })) as StoredEvent[]
    },
    async createEvent(row) {
      await directus().request(createItem('events', row as Loose, { fields: ['id'] } as Loose))
    },
    async updateEvent(id, patch) {
      await directus().request(updateItem('events', id, patch as Loose, { fields: ['id'] } as Loose))
    },
    async memberRole(user, partner) {
      const [row] = await rows('partner_members', {
        fields: ['role'],
        filter: { user: { _eq: user }, partner: { _eq: partner }, status: { _eq: 'active' } },
        limit: 1,
      })
      if (!row) return null
      return row.role === 'owner' ? 'owner' : 'editor'
    },
    async partnerExists(partner) {
      const found = await rows('partners', { fields: ['id'], filter: { id: { _eq: partner } }, limit: 1 })
      return found.length > 0
    },
    async log(partner, by, note) {
      await logReview('partners', partner, 'submitted', by, note)
    },
  }
}
