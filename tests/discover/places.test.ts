import { describe, expect, it } from 'vitest'
import type { Asset } from '../../shared/directus/rows'
import {
  categoryCounts,
  countyNames,
  filterPlaces,
  normalizeUrl,
  placeAddress,
  placesInBounds,
} from '../../app/utils/discover'

const place = (
  id: number,
  name: string,
  category: string,
  county: string | null,
  city: string | null,
  lng = -75.5,
  lat = 42.3,
) =>
  ({
    id,
    name,
    category,
    county: county ? { county } : null,
    city,
    location: { type: 'Point', coordinates: [lng, lat] },
  }) as Asset

const assets = [
  place(1, 'Hollybrook Country Club', 'Golf', 'Tioga', 'Spencer'),
  place(2, 'Links at Hiawatha Landing', 'Golf', 'Tioga', 'Owego', -76.2, 42.1),
  place(3, 'Corning Museum', 'Museum / Library / Cultural Center', 'Broome', 'Binghamton', -75.9, 42.1),
  place(4, 'Outpost', 'Racing', null, null, -74.5, 42.6),
]

describe('Discover filters', () => {
  it('combines county, category and every search word', () => {
    expect(filterPlaces(assets, { county: 'Tioga' }).map((a) => a.id)).toEqual([1, 2])
    expect(filterPlaces(assets, { category: 'Golf', county: 'Broome' })).toEqual([])
    expect(filterPlaces(assets, { q: 'owego golf' }).map((a) => a.id)).toEqual([2])
    expect(filterPlaces(assets, { q: '  ' })).toHaveLength(4)
  })

  it('counts categories for the chips without the category filter', () => {
    const rest = filterPlaces(assets, { category: 'Golf', county: 'Tioga' }, { ignoreCategory: true })
    expect(categoryCounts(rest)).toEqual([{ category: 'Golf', count: 2 }])
    expect(categoryCounts(assets)[0]).toEqual({ category: 'Golf', count: 2 })
  })

  it('lists counties once, sorted, ignoring places without one', () => {
    expect(countyNames(assets)).toEqual(['Broome', 'Tioga'])
  })

  it('finds the places in the visible rectangle', () => {
    expect(placesInBounds(assets, [-76.5, 42, -75.8, 42.2])).toEqual([2, 3])
  })

  it('formats addresses and links', () => {
    expect(placeAddress({ address: '1 Main St', city: 'Owego', state: 'NY', zip: '13827' })).toBe(
      '1 Main St, Owego, NY 13827',
    )
    expect(placeAddress({ address: null, city: 'Owego', state: null, zip: null })).toBe('Owego')
    expect(normalizeUrl('example.org')).toBe('https://example.org')
    expect(normalizeUrl('http://example.org')).toBe('http://example.org')
  })
})
