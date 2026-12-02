// The shapes shared by the search routes (server/api/search, server/api/ask.post.ts) and the search UI. Imported
// explicitly: `import type { SearchResult } from '#shared/search'`.

export type SearchKind =
  | 'service'
  | 'partner'
  | 'journey'
  | 'project'
  | 'opportunity'
  | 'event'
  | 'news'
  | 'industry'
  | 'podcast'
  | 'asset'
  | 'page'

export interface SearchResult {
  kind: SearchKind
  title: string
  /** A site path, or a full URL when `external`. */
  url: string
  external?: boolean
  /** The "need" line in the visitor's own words, when the row has one. */
  need?: string
  /** Short plain-text line under the title. */
  summary?: string
  /** What the row sits under: a partner's services, an asset's county. */
  parent?: string
  /** The search phrases (or need line) that matched the query, so the UI can say why a result is there. */
  matched?: string[]
  score: number
}

export interface SearchGroup {
  kind: SearchKind
  label: string
  results: SearchResult[]
}

export interface SearchResponse {
  query: string
  /** Every hit, best first. */
  results: SearchResult[]
  /** The same hits grouped by type, groups ordered by their best hit. */
  groups: SearchGroup[]
  /** Up to three titles or phrases that complete what was typed. */
  suggestions: string[]
}

/** An example question for the empty search state. `kind` says where it came from. */
export interface SearchPrompt {
  text: string
  url?: string
  kind: 'journey' | 'service' | 'builtin'
}

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  service: 'Services',
  partner: 'Partners',
  journey: 'Ways we can help',
  project: 'Public investments',
  opportunity: 'Development opportunities',
  event: 'Events',
  news: 'News and stories',
  industry: 'Industries',
  podcast: 'Podcast',
  asset: 'Regional assets',
  page: 'Pages',
}

/** Singular, for a line of text ("Service: Site Selection"). */
export const SEARCH_KIND_NAME: Record<SearchKind, string> = {
  service: 'Service',
  partner: 'Partner',
  journey: 'Question',
  project: 'Public investment',
  opportunity: 'Development opportunity',
  event: 'Event',
  news: 'News story',
  industry: 'Industry',
  podcast: 'Podcast episode',
  asset: 'Regional asset',
  page: 'Page',
}

export const SEARCH_KIND_ICON: Record<SearchKind, string> = {
  service: 'lucide:briefcase',
  partner: 'lucide:handshake',
  journey: 'lucide:compass',
  project: 'lucide:landmark',
  opportunity: 'lucide:building-2',
  event: 'lucide:calendar',
  news: 'lucide:newspaper',
  industry: 'lucide:factory',
  podcast: 'lucide:mic',
  asset: 'lucide:map-pin',
  page: 'lucide:file-text',
}

/** The order groups fall in when their best hits tie. */
export const SEARCH_KIND_ORDER: SearchKind[] = [
  'journey',
  'service',
  'partner',
  'opportunity',
  'project',
  'industry',
  'event',
  'news',
  'podcast',
  'page',
  'asset',
]

/** The shortest query worth sending. */
export const SEARCH_MIN_LENGTH = 2
export const SEARCH_MAX_LENGTH = 200

/** Ask SO-TIER: the short answer shown above the results. */
export interface AskSource {
  title: string
  url: string
  external?: boolean
}

export type AskResponse =
  | { enabled: false }
  | {
      enabled: true
      /** Two or three plain-text sentences. Empty when there was nothing to answer from. */
      answer: string
      /** False when the model said the portal's content does not cover the question. */
      covered: boolean
      sources: AskSource[]
    }

export const ASK_MAX_LENGTH = SEARCH_MAX_LENGTH

/**
 * Whether a query reads as a question worth an answer rather than a keyword. A word or a name ("incentives",
 * "Corning") gets the ordinary results; three words or more, or anything ending in "?", gets an answer.
 */
export function isAskable(query: string): boolean {
  const q = query.trim()
  if (q.length < 8 || q.length > ASK_MAX_LENGTH) return false
  return q.endsWith('?') || q.split(/\s+/).length >= 3
}

/** A service as `GET /api/services` returns it. */
export interface ServiceSummary {
  id: string
  name: string
  /** Stable URL piece derived from the name: "site-selection". */
  slug: string
  description: string | null
  icon: string | null
  need: string | null
  partnerCount: number
}

export interface ServicePartner {
  id: number
  name: string
  slug: string | null
  description: string | null
  logo: string | null
  website: string | null
  phone: string | null
  email: string | null
  city: string | null
  category: string[]
  /** Every service the partner offers, so the finder can show the others. */
  services: { id: string; name: string }[]
}

export interface JourneySummary {
  id: string
  question: string
  description: string | null
  icon: string | null
  destination: string
  nextStepLabel: string | null
  nextStepUrl: string | null
}

/** "Incentives & Capital" becomes "incentives-capital"; used in `/partners?need=` links and `/api/services/<slug>`. */
export function serviceSlug(name: string | null | undefined): string {
  return String(name ?? '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
