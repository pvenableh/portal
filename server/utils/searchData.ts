/**
 * What search reads from Directus, and how.
 *
 * Public reads (partners, projects, events, news, industries, assets, development opportunities, partner_categories)
 * use the public client. The newer collections (`journeys`, `partners_services`, `podcast_episodes`, `portal_globals`)
 * are readable only by the "Portal Server" account (docs/directus/portal-schema.md, permission matrix), so they use
 * `DIRECTUS_SERVER_TOKEN`. With no token those reads are skipped (logged once) and search runs on public content, with
 * partners' services taken from the four legacy `service_one`..`service_four` fields instead of the junction.
 *
 * The only write is the search-miss log (server/api/search/miss.post.ts, writeSearchMiss below).
 */
import { createDirectus, createItem, readItems, readSingleton, rest, staticToken, updateItem } from '@directus/sdk'
import { serviceSlug } from '#shared/search'

type Query = Record<string, unknown>
export type Row = Record<string, any>

let warnedNoToken = false

/** The server token, or undefined. Read from the environment at call time; never logged or put in runtime config. */
export function serverToken(): string | undefined {
  return process.env.DIRECTUS_SERVER_TOKEN?.trim() || undefined
}

function serverClient() {
  const token = serverToken()
  if (!token) {
    if (!warnedNoToken) {
      warnedNoToken = true
      console.warn(
        '[search] DIRECTUS_SERVER_TOKEN is not set: journeys, the partner-service junction, podcast episodes, the Ask switch and the miss log are skipped',
      )
    }
    return null
  }
  return createDirectus(useRuntimeConfig().public.directusUrl as string)
    .with(staticToken(token))
    .with(rest())
}

/** Reads every row of a public collection. Throws on failure (callers decide whether that is fatal). */
export async function readPublic(collection: string, query: Query): Promise<Row[]> {
  return (await getPublicDirectus().request(readItems(collection as never, query as never))) as Row[]
}

/** Reads as the Portal Server account. Resolves to null when there is no token. */
export async function readServer(collection: string, query: Query): Promise<Row[] | null> {
  const client = serverClient()
  if (!client) return null
  return (await client.request(readItems(collection as never, query as never))) as Row[]
}

/** The Ask switch row. `ask_ai_enabled` is true only when staff turned it on; anything else is off. */
export async function readAskSwitch(): Promise<boolean> {
  const client = serverClient()
  if (!client) return false
  const row = (await client.request(
    readSingleton('portal_globals' as never, { fields: ['ask_ai_enabled'] } as never),
  )) as Row
  return row?.ask_ai_enabled === true
}

// --- Services and partners ----------------------------------------------------------------------------------------

export interface ServiceRow {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  need: string | null
  phrases: string[]
}

export interface PartnerRow {
  id: number
  partner: string
  slug: string | null
  description: string | null
  category: string[]
  city: string | null
  website: string | null
  phone: string | null
  email: string | null
  logo: string | null
  search_phrases: string[]
  /** Service ids, in the partner's own order. */
  serviceIds: string[]
}

export interface ServiceData {
  services: ServiceRow[]
  partners: PartnerRow[]
}

const DATA_TTL = 5 * 60 * 1000
let held: { at: number; data: ServiceData } | null = null
let inflight: Promise<ServiceData> | null = null

const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((v) => String(v ?? '').trim()).filter(Boolean) : []

/**
 * The published services and partners, with each partner's service ids resolved. Uses `partners_services` when the
 * server token can read it and it holds rows; otherwise the legacy `service_one`..`service_four` fields, so the partner
 * finder works from the first day. Cached five minutes, shared by the index and the /api/services routes.
 */
export async function getServiceData(): Promise<ServiceData> {
  if (held && Date.now() - held.at < DATA_TTL) return held.data
  inflight ??= loadServiceData()
    .then((data) => {
      held = { at: Date.now(), data }
      return data
    })
    .finally(() => {
      inflight = null
    })
  try {
    return await inflight
  } catch (error) {
    if (held) return held.data
    throw error
  }
}

async function loadServiceData(): Promise<ServiceData> {
  const [categories, partners, junction] = await Promise.all([
    readPublic('partner_categories', {
      fields: ['id', 'name', 'description', 'icon', 'need', 'search_phrases', 'sort'],
      filter: { status: { _eq: 'published' } },
      sort: ['sort', 'name'],
      limit: -1,
    }),
    readPublic('partners', {
      fields: [
        'id',
        'partner',
        'slug',
        'description',
        'category',
        'city',
        'website',
        'phone',
        'email',
        'logo',
        'search_phrases',
        'sort',
        'service_one',
        'service_two',
        'service_three',
        'service_four',
      ],
      filter: { status: { _eq: 'published' } },
      sort: ['sort', 'partner'],
      limit: -1,
    }),
    readServer('partners_services', {
      fields: ['partners_id', 'partner_categories_id', 'sort'],
      sort: ['sort'],
      limit: -1,
    }).catch((error) => {
      console.warn(
        '[search] could not read partners_services, using the legacy service fields',
        error?.message ?? error,
      )
      return null
    }),
  ])

  const services: ServiceRow[] = categories
    .filter((c) => c.id && c.name)
    .map((c) => ({
      id: String(c.id),
      name: String(c.name),
      slug: serviceSlug(c.name),
      description: c.description ?? null,
      icon: c.icon ?? null,
      need: c.need?.trim() || null,
      phrases: list(c.search_phrases),
    }))
  const known = new Set(services.map((s) => s.id))

  const fromJunction = new Map<number, string[]>()
  for (const link of junction ?? []) {
    const pid = Number(link.partners_id)
    const sid = String(link.partner_categories_id)
    if (!known.has(sid)) continue
    fromJunction.set(pid, [...(fromJunction.get(pid) ?? []), sid])
  }
  const useJunction = fromJunction.size > 0

  const rows: PartnerRow[] = partners
    .filter((p) => p.id && p.partner)
    .map((p) => {
      const legacy = [p.service_one, p.service_two, p.service_three, p.service_four].filter(Boolean).map(String)
      const ids = (useJunction ? (fromJunction.get(Number(p.id)) ?? []) : legacy).filter((id) => known.has(id))
      return {
        id: Number(p.id),
        partner: String(p.partner),
        slug: p.slug || null,
        description: p.description ?? null,
        category: list(p.category),
        city: p.city ?? null,
        website: p.website ?? null,
        phone: p.phone ?? null,
        email: p.email ?? null,
        logo: p.logo ?? null,
        search_phrases: list(p.search_phrases),
        serviceIds: [...new Set(ids)],
      }
    })

  return { services, partners: rows }
}

// --- The one write: the search-miss log ---------------------------------------------------------------------------

/** Lower case, single spaces: the `unique_key` of a `search_misses` row. */
export const missKey = (query: string) => query.toLowerCase().replace(/\s+/g, ' ').trim()

interface MissClient {
  find(key: string): Promise<{ id: string; count: number | null } | undefined>
  create(row: Record<string, unknown>): Promise<unknown>
  update(id: string, row: Record<string, unknown>): Promise<unknown>
}

function directusMissClient(): MissClient | null {
  const client = serverClient()
  if (!client) return null
  return {
    async find(key) {
      const rows = (await client.request(
        readItems(
          'search_misses' as never,
          { fields: ['id', 'count'], filter: { unique_key: { _eq: key } }, limit: 1 } as never,
        ),
      )) as Row[]
      return rows[0] as { id: string; count: number | null } | undefined
    },
    create: (row) => client.request(createItem('search_misses' as never, row as never)),
    update: (id, row) => client.request(updateItem('search_misses' as never, id, row as never)),
  }
}

/**
 * Logs a zero-result search: creates the row, or bumps `count` and `last_seen` when the query was seen before. A logged
 * no-op (returns false) when there is no server token. `client` is injectable for tests.
 */
export async function writeSearchMiss(
  query: string,
  client: MissClient | null = directusMissClient(),
  now = new Date(),
): Promise<boolean> {
  if (!client) return false
  const key = missKey(query)
  const stamp = now.toISOString()
  const bump = async (existing: { id: string; count: number | null }) => {
    await client.update(existing.id, { count: (existing.count ?? 1) + 1, last_seen: stamp })
  }
  const existing = await client.find(key)
  if (existing) {
    await bump(existing)
    return true
  }
  try {
    await client.create({ unique_key: key, query: query.slice(0, 200), count: 1, first_seen: stamp, last_seen: stamp })
  } catch (error) {
    // Two instances logging the same query at once: the unique key refuses the second create, so count it instead.
    const raced = await client.find(key)
    if (!raced) throw error
    await bump(raced)
  }
  return true
}

export type { MissClient }
