// Featured spots on Discover. Pure helpers (no Nuxt, no Directus) so the tests can reach them: the row in, the public
// shape out, and the rule for which rows are live today. The read itself is in server/utils/promotionsData.ts.
import type { PromotionKind, PromotionPlacement, PromotionsResponse, PublicPromotion } from '../../shared/promotions'
import { PROMOTION_LIMITS } from '../../shared/utils/manage'

/** The fields the route asks Directus for. `submitted_by`, the stamps and the review status are deliberately absent. */
export const PROMOTION_FIELDS = [
  'id',
  'sort',
  'kind',
  'title',
  'blurb',
  'image',
  'link_url',
  'link_label',
  'placement',
  'starts_on',
  'ends_on',
  { partner: ['partner'] },
] as const

export interface PromotionRow {
  id: string
  status?: string | null
  sort?: number | null
  kind?: string | null
  title?: string | null
  blurb?: string | null
  image?: string | { id?: string } | null
  link_url?: string | null
  link_label?: string | null
  placement?: string | null
  starts_on?: string | null
  ends_on?: string | null
  partner?: { partner?: string | null } | string | number | null
}

const KINDS: PromotionKind[] = ['chamber', 'small_business', 'media_partner', 'other']
const PLACEMENTS: PromotionPlacement[] = ['discover_featured', 'discover_spotlight']

/** Today in the region's time zone, as YYYY-MM-DD: a spot ending "today" is live until midnight in New York. */
export function todayInNewYork(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Published, started, and not yet ended (both dates optional, both inclusive). Dates are plain YYYY-MM-DD. */
export function isLive(row: PromotionRow, today: string): boolean {
  if (row.status !== 'published') return false
  const starts = row.starts_on?.slice(0, 10)
  const ends = row.ends_on?.slice(0, 10)
  if (starts && starts > today) return false
  if (ends && ends < today) return false
  return true
}

/** Only absolute http(s) addresses are linked; anything else (javascript:, data:, relative paths) is dropped. */
export function safeUrl(value: string | null | undefined): string | null {
  const text = value?.trim()
  if (!text) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(candidate)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

function plain(value: string | null | undefined, max: number): string | null {
  const text = value
    ?.replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return null
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** The public shape of one row. Returns null when the row is unusable (no title). */
export function toPublicPromotion(row: PromotionRow): PublicPromotion | null {
  const title = plain(row.title, PROMOTION_LIMITS.title)
  if (!title) return null
  const image = typeof row.image === 'string' ? row.image : (row.image?.id ?? null)
  const partner = row.partner && typeof row.partner === 'object' ? plain(row.partner.partner, 120) : null
  return {
    id: row.id,
    kind: KINDS.includes(row.kind as PromotionKind) ? (row.kind as PromotionKind) : 'other',
    title,
    blurb: plain(row.blurb, PROMOTION_LIMITS.blurb),
    image: image || null,
    linkUrl: safeUrl(row.link_url),
    linkLabel: plain(row.link_label, PROMOTION_LIMITS.linkLabel),
    by: partner,
    startsOn: row.starts_on?.slice(0, 10) ?? null,
    endsOn: row.ends_on?.slice(0, 10) ?? null,
  }
}

/** Live rows only, in staff's `sort` order (rows with no sort last, then earliest start), split by placement. */
export function groupPromotions(rows: PromotionRow[], today: string): PromotionsResponse {
  const live = rows
    .filter((row) => isLive(row, today))
    .sort(
      (a, b) =>
        (a.sort ?? Number.MAX_SAFE_INTEGER) - (b.sort ?? Number.MAX_SAFE_INTEGER) ||
        (a.starts_on ?? '').localeCompare(b.starts_on ?? ''),
    )
  const result: PromotionsResponse = { featured: [], spotlight: [] }
  for (const row of live) {
    // A row with no placement is a featured spot; an unknown placement is not shown anywhere.
    const placement = (row.placement || 'discover_featured') as PromotionPlacement
    if (!PLACEMENTS.includes(placement)) continue
    const item = toPublicPromotion(row)
    if (item) (placement === 'discover_spotlight' ? result.spotlight : result.featured).push(item)
  }
  return result
}
