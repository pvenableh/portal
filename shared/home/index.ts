// Shapes and pure helpers shared by the home page, the partner finder, their routes and their tests.
// Imported explicitly: `import { matchPartners } from '#shared/home'`.

/** A partner as `GET /api/partners` returns it: the fields a visitor sees on a card. */
export interface PartnerListItem {
  id: number
  name: string
  /** Null for a partner staff have not given a slug yet: it has a card but no detail page. */
  slug: string | null
  /** Plain text, trimmed to a card's length. */
  summary: string | null
  logo: string | null
  website: string | null
  phone: string | null
  email: string | null
  city: string | null
  /** "Chamber", "Economic Developer", … */
  category: string[]
  /** Ids of the services the partner offers (the finder's chips use these). */
  serviceIds: string[]
}

export interface PartnerEvent {
  id: number
  title: string
  date: string
  time: string | null
  location: string | null
  url: string | null
  link: string | null
}

export interface PartnerOpportunity {
  id: string
  title: string
  slug: string
  type: string | null
  city: string | null
  size: number | null
}

/** A partner as `GET /api/partners/<slug>` returns it. */
export interface PartnerDetail {
  id: number
  name: string
  slug: string
  /** Cleaned HTML (paragraphs, lists, links). */
  descriptionHtml: string | null
  summary: string | null
  logo: string | null
  website: string | null
  phone: string | null
  email: string | null
  category: string[]
  address: { line1: string | null; line2: string | null; city: string | null; state: string | null; zip: string | null }
  /** [longitude, latitude] when staff placed the partner on the map. */
  coordinates: [number, number] | null
  services: { id: string; name: string; slug: string }[]
  events: PartnerEvent[]
  opportunities: PartnerOpportunity[]
}

/** Live numbers for the home page. A `null` means that count could not be read: the page leaves that figure out. */
export interface HomeStats {
  partners: number | null
  upcomingEvents: number | null
  regionalAssets: number | null
  parks: number | null
  craftBeverages: number | null
  carousels: number | null
  opportunities: number | null
  industries: number | null
  chambers: number | null
  economicDevelopers: number | null
  startUpHubs: number | null
  planners: number | null
}

export interface FinderFilters {
  /** Service ids. Empty = every partner. */
  services: string[]
  /** Partner category names. Empty = any. */
  categories: string[]
}

export interface PartnerMatch<T extends PartnerListItem = PartnerListItem> {
  partner: T
  /** How many of the selected services the partner offers (0 when none are selected). */
  hits: number
}

/**
 * The partners the finder lists. With services selected: every partner offering at least one of them (match any),
 * those offering more of them first, then by name. With none: everyone, by name. `categories` narrows by the partner's
 * own category (any of the picked ones).
 */
export function matchPartners<T extends PartnerListItem>(partners: T[], filters: FinderFilters): PartnerMatch<T>[] {
  const wanted = new Set(filters.services)
  const cats = new Set(filters.categories)
  return partners
    .filter((p) => !cats.size || p.category.some((c) => cats.has(c)))
    .map((partner) => ({ partner, hits: partner.serviceIds.filter((id) => wanted.has(id)).length }))
    .filter((m) => !wanted.size || m.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.partner.name.localeCompare(b.partner.name))
}

/** The `need` query value ("site-selection,incentives-capital") as slugs, trimmed, lower case, no duplicates. */
export function parseNeed(value: unknown): string[] {
  const raw = Array.isArray(value) ? value.join(',') : typeof value === 'string' ? value : ''
  return [
    ...new Set(
      raw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => /^[a-z0-9-]{1,80}$/.test(s)),
    ),
  ]
}

/** The reverse of `parseNeed`, or undefined when nothing is selected (so the URL stays clean). */
export function formatNeed(slugs: string[]): string | undefined {
  return slugs.length ? slugs.join(',') : undefined
}

/** A question tile on the home page. Directus `journeys` rows become these; the built-in set fills in until staff write some. */
export interface HomeTile {
  id: string
  question: string
  description: string | null
  /** A lucide icon name without the prefix. */
  icon: string
  to: string
  external?: boolean
  /** Brand treatment: the "promote my business" tile is the one filled call to action. */
  emphasis?: boolean
}

export const DEFAULT_TILES: HomeTile[] = [
  {
    id: 'discover',
    question: 'I want to discover the region',
    description: 'Parks, museums, craft beverages and more across eight counties, on a live map.',
    icon: 'map',
    to: '/discover-southern-tier',
  },
  {
    id: 'relocate',
    question: 'Are you looking to relocate?',
    description: 'Sites and properties ready now, and the partners who help you choose.',
    icon: 'building-2',
    to: '/development-opportunities',
  },
  {
    id: 'grow',
    question: 'I want to grow my business',
    description: 'Capital, talent, planning and start-up help from the region’s partners.',
    icon: 'trending-up',
    to: '/partners',
  },
  {
    id: 'partner',
    question: 'I need a partner or service',
    description: 'Say what you’re looking for and see every organization that offers it.',
    icon: 'handshake',
    to: '/partners',
  },
  {
    id: 'promote',
    question: 'Would you like to promote your business here?',
    description: 'Create an account to list your business, events and stories.',
    icon: 'megaphone',
    to: '/manage',
    emphasis: true,
  },
  {
    id: 'invest',
    question: 'I want to invest or see opportunities',
    description: 'Public investments and development opportunities across the region.',
    icon: 'landmark',
    to: '/public-investments',
  },
  {
    id: 'events',
    question: 'What’s happening in the region?',
    description: 'Business and community events, plus news and success stories.',
    icon: 'calendar',
    to: '/events',
  },
]

/** Journey `icon` values come from staff: only plain lucide names are used, anything else falls back. */
export function tileIcon(icon: string | null | undefined, fallback = 'compass'): string {
  const name = String(icon ?? '').replace(/^lucide:/, '')
  return /^[a-z0-9-]{2,40}$/.test(name) ? name : fallback
}
