/** Helpers for the partner routes: the plain-text summary and the row-to-list-item mapping. Pure, so tests reach it. */
import type { PartnerListItem } from '#shared/home'
import type { PartnerRow } from './searchData'

export function plainText(html: string | null | undefined): string {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

export function summarize(html: string | null | undefined, max = 180): string | null {
  const text = plainText(html)
  if (!text) return null
  if (text.length <= max) return text
  return text.slice(0, max).replace(/\s+\S*$/, '') + '…'
}

export function toListItem(p: PartnerRow): PartnerListItem {
  return {
    id: p.id,
    name: p.partner,
    slug: p.slug,
    summary: summarize(p.description),
    logo: p.logo,
    website: p.website,
    phone: p.phone,
    email: p.email,
    city: p.city,
    category: p.category,
    serviceIds: p.serviceIds,
  }
}
