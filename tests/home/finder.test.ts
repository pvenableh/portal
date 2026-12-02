import { describe, expect, it } from 'vitest'
import { DEFAULT_TILES, formatNeed, matchPartners, parseNeed, tileIcon, type PartnerListItem } from '../../shared/home'
import { plainText, summarize, toListItem } from '../../server/utils/partnerFinder'
import type { PartnerRow } from '../../server/utils/searchData'

const partner = (id: number, name: string, serviceIds: string[], category = ['Chamber']): PartnerListItem => ({
  id,
  name,
  slug: name.toLowerCase().replace(/\W+/g, '-'),
  summary: null,
  logo: null,
  website: null,
  phone: null,
  email: null,
  city: null,
  category,
  serviceIds,
})

const list = [
  partner(1, 'Zeta Chamber', ['site']),
  partner(2, 'Alpha Developers', ['site', 'money'], ['Economic Developer']),
  partner(3, 'Beta Planners', ['money'], ['Planner']),
  partner(4, 'Gamma Tourism', ['visit'], ['Tourism']),
]

describe('matchPartners', () => {
  it('lists everyone by name when nothing is selected', () => {
    expect(matchPartners(list, { services: [], categories: [] }).map((m) => m.partner.name)).toEqual([
      'Alpha Developers',
      'Beta Planners',
      'Gamma Tourism',
      'Zeta Chamber',
    ])
  })

  it('matches any selected service, partners offering more of them first', () => {
    const out = matchPartners(list, { services: ['site', 'money'], categories: [] })
    expect(out.map((m) => [m.partner.name, m.hits])).toEqual([
      ['Alpha Developers', 2],
      ['Beta Planners', 1],
      ['Zeta Chamber', 1],
    ])
  })

  it('leaves out partners that offer none of the selection', () => {
    expect(matchPartners(list, { services: ['site'], categories: [] }).map((m) => m.partner.id)).toEqual([2, 1])
  })

  it('narrows by partner category on top of the services', () => {
    const out = matchPartners(list, { services: ['site', 'money'], categories: ['Planner', 'Chamber'] })
    expect(out.map((m) => m.partner.name)).toEqual(['Beta Planners', 'Zeta Chamber'])
  })

  it('returns nothing for a service no one offers', () => {
    expect(matchPartners(list, { services: ['unknown'], categories: [] })).toEqual([])
  })
})

describe('need query', () => {
  it('parses a comma list, trims, lowercases and drops duplicates and junk', () => {
    expect(parseNeed(' Site-Selection,incentives-capital,site-selection,<script>,')).toEqual([
      'site-selection',
      'incentives-capital',
    ])
    expect(parseNeed(['a', 'b,c'])).toEqual(['a', 'b', 'c'])
    expect(parseNeed(undefined)).toEqual([])
    expect(parseNeed(null)).toEqual([])
  })

  it('formats back, and gives undefined for nothing so the URL stays clean', () => {
    expect(formatNeed(['a', 'b'])).toBe('a,b')
    expect(formatNeed([])).toBeUndefined()
  })
})

describe('home tiles', () => {
  it('ships a fallback set with the questions the client asked for, each with a destination', () => {
    const questions = DEFAULT_TILES.map((t) => t.question.toLowerCase()).join(' | ')
    for (const word of ['discover', 'relocate', 'grow', 'partner', 'promote', 'invest'])
      expect(questions).toContain(word)
    for (const tile of DEFAULT_TILES) expect(tile.to.startsWith('/')).toBe(true)
  })

  it('sends "promote my business" to /manage', () => {
    expect(DEFAULT_TILES.find((t) => t.id === 'promote')?.to).toBe('/manage')
  })

  it('accepts only plain lucide names from staff-written icons', () => {
    expect(tileIcon('lucide:map')).toBe('map')
    expect(tileIcon('building-2')).toBe('building-2')
    expect(tileIcon('<img src=x>')).toBe('compass')
    expect(tileIcon(null, 'x1')).toBe('x1')
  })
})

describe('partner list mapping', () => {
  it('summarizes HTML to a short plain line', () => {
    expect(plainText('<p>Grants &amp; loans&nbsp;for <b>you</b></p>')).toBe('Grants & loans for you')
    expect(summarize(null)).toBeNull()
    const long = summarize(`<p>${'word '.repeat(80)}</p>`, 50)!
    expect(long.length).toBeLessThanOrEqual(51)
    expect(long.endsWith('…')).toBe(true)
  })

  it('exposes only public card fields', () => {
    const row: PartnerRow & { owner: string; submitted_by: string } = {
      id: 1,
      partner: 'Acme',
      slug: 'acme',
      description: '<p>Hello</p>',
      category: ['Chamber'],
      city: 'Corning',
      website: 'https://acme.test',
      phone: null,
      email: null,
      logo: null,
      search_phrases: ['secret phrase'],
      serviceIds: ['s1'],
      owner: 'user-1',
      submitted_by: 'user-2',
    }
    const item = toListItem(row)
    expect(Object.keys(item).sort()).toEqual(
      ['category', 'city', 'email', 'id', 'logo', 'name', 'phone', 'serviceIds', 'slug', 'summary', 'website'].sort(),
    )
    expect(JSON.stringify(item)).not.toContain('user-')
    expect(item.summary).toBe('Hello')
  })
})
