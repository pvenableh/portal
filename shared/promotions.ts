// What the public site may know about a featured spot (`promotions`). Nothing about who submitted it, its review status
// or its audit stamps ever leaves the server: see server/utils/promotions.ts.

export type PromotionKind = 'chamber' | 'small_business' | 'media_partner' | 'other'
export type PromotionPlacement = 'discover_featured' | 'discover_spotlight'

export interface PublicPromotion {
  id: string
  kind: PromotionKind
  title: string
  blurb: string | null
  /** A Directus file id; build the URL with `useAssetUrl()`. */
  image: string | null
  /** An absolute http(s) address, or null. */
  linkUrl: string | null
  linkLabel: string | null
  /** The partner's name, when the spot belongs to one. */
  by: string | null
  startsOn: string | null
  endsOn: string | null
}

export interface PromotionsResponse {
  featured: PublicPromotion[]
  spotlight: PublicPromotion[]
}

export const PROMOTION_KIND_LABELS: Record<PromotionKind, string> = {
  chamber: 'Chamber of commerce',
  small_business: 'Small business',
  media_partner: 'Media partner',
  other: 'Community',
}
