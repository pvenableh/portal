// Discover's data rules, kept free of Vue and Nuxt so the tests can reach them.
import type { Asset } from '../../shared/directus/rows'
import type { MapColor } from '../../shared/types/portal'

/** Legend colours per category: the brand map's, unchanged. A category not listed here gets the fallback grey-blue. */
export const DISCOVER_COLORS: MapColor[] = [
  { color: '#12efff', category: 'Medical Facility' },
  { color: '#7a524b', category: 'Airports' },
  { color: '#04d13b', category: 'Parks / Campgrounds / Trails' },
  { color: '#1bfa9b', category: 'University / College' },
  { color: '#147530', category: 'Golf' },
  { color: '#003870', category: 'Carousel' },
  { color: '#ffe712', category: 'Museum / Library / Cultural Center' },
  { color: '#80695b', category: 'Caves' },
  { color: '#a6850f', category: 'Craft Beverages' },
  { color: '#ba5543', category: 'Ski Resort' },
  { color: '#8505fc', category: 'Arts & Entertainment' },
  { color: '#ffa812', category: 'Racing' },
  { color: '#00bfff', category: 'Family Fun / Amusement' },
  { color: '#fa3d1b', category: 'Outdoor Fun & Sports' },
  { color: '#de1cfc', category: 'Indoor Fun & Sports' },
  { color: '#a66435', category: 'Fairgrounds' },
]
export const FALLBACK_CATEGORY_COLOR = '#5b7083'

export const categoryColor = (category: string) =>
  DISCOVER_COLORS.find((c) => c.category === category)?.color ?? FALLBACK_CATEGORY_COLOR

export interface PlaceFilters {
  category?: string
  county?: string
  q?: string
}

const norm = (value: string | null | undefined) => (value ?? '').toLowerCase()

/** Which places match: a county, a category, and every word of the search in the name, city or category. */
export function filterPlaces(
  assets: Asset[],
  filters: PlaceFilters,
  options: { ignoreCategory?: boolean } = {},
): Asset[] {
  const words = norm(filters.q).split(/\s+/).filter(Boolean)
  return assets.filter((item) => {
    if (filters.county && item.county?.county !== filters.county) return false
    if (!options.ignoreCategory && filters.category && item.category !== filters.category) return false
    if (!words.length) return true
    const haystack = `${norm(item.name)} ${norm(item.city)} ${norm(item.category)}`
    return words.every((word) => haystack.includes(word))
  })
}

/** Places per category, most first. */
export function categoryCounts(assets: Asset[]): { category: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const item of assets) counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category))
}

export function countyNames(assets: Asset[]): string[] {
  return [...new Set(assets.map((a) => a.county?.county).filter((c): c is string => !!c))].sort()
}

/** "123 Main St, Oneonta, NY 13820", whatever parts exist. */
export function placeAddress(item: Pick<Asset, 'address' | 'city' | 'state' | 'zip'>): string {
  const street = item.address?.trim()
  const cityLine = [item.city?.trim(), [item.state?.trim(), item.zip?.trim()].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')
  return [street, cityLine].filter(Boolean).join(', ')
}

export function normalizeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`
}

/** Ids of the places inside [west, south, east, north]. */
export function placesInBounds(assets: Asset[], bounds: [number, number, number, number]): number[] {
  const [west, south, east, north] = bounds
  return assets
    .filter((a) => {
      const point = a.location?.coordinates
      return !!point && point[0] >= west && point[0] <= east && point[1] >= south && point[1] <= north
    })
    .map((a) => a.id)
}

/** Legend colours for the public investment categories. */
export const PROJECT_COLORS: MapColor[] = [
  { color: '#1bfa9b', category: 'Economic Development' },
  { color: '#fa3d1b', category: 'Asset / Infrastructure Development' },
  { color: '#7a524b', category: 'Community Development' },
  { color: '#49a57e', category: 'Shared Services / Planning' },
  { color: '#ba5543', category: 'Workforce / Education Development' },
]
export const projectColor = (category: string | null) =>
  PROJECT_COLORS.find((c) => c.category === category)?.color ?? FALLBACK_CATEGORY_COLOR
