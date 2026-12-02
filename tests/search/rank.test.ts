import { describe, expect, it } from 'vitest'
import { entriesFrom } from '../../server/utils/searchIndex'
import { norm, rank, related, suggest, tokenize } from '../../server/utils/searchRank'
import { groupResults } from '../../server/utils/searchResponse'
import { isAskable, serviceSlug } from '../../shared/search'

const services = [
  { id: 's1', name: 'Site Selection', slug: 'site-selection', description: null, icon: null, need: null, phrases: [] },
  {
    id: 's2',
    name: 'Incentives & Capital',
    slug: 'incentives-capital',
    description: 'Grants and loans.',
    icon: null,
    need: 'Show me the money',
    phrases: ['funding for my plant'],
  },
  { id: 's3', name: 'Start-Up Help', slug: 'start-up-help', description: null, icon: null, need: null, phrases: [] },
]
const partner = (id: number, name: string, serviceIds: string[], extra: Record<string, unknown> = {}) => ({
  id,
  partner: name,
  slug: name.toLowerCase().replace(/\W+/g, '-'),
  description: null,
  category: ['Chamber'],
  city: 'Corning',
  website: null,
  phone: null,
  email: null,
  logo: null,
  search_phrases: [],
  serviceIds,
  ...extra,
})
const data = {
  services,
  partners: [
    partner(1, 'Tioga County EDP', ['s1']),
    partner(2, 'Corning Chamber', ['s2', 's3'], { search_phrases: ['glass makers'] }),
  ],
}
const empty = {
  journeys: [],
  projects: [],
  opportunities: [],
  events: [],
  news: [],
  industries: [],
  assets: [],
  podcasts: [],
}
const rows = {
  ...empty,
  journeys: [
    {
      id: 'j1',
      question: 'I want to relocate my business',
      destination: '/partners?need=site-selection',
      search_phrases: ['move my company here', 'relocate'],
    },
  ],
  events: [
    {
      id: 1,
      title: 'Business After Hours',
      date: '2030-01-01',
      description: 'Networking',
      county: { county: 'Tioga' },
    },
  ],
  assets: [
    { id: 1, name: 'Site Selection Park', category: 'Parks / Campground / Trails', county: { county: 'Tioga' } },
  ],
}
const entries = entriesFrom(rows as never, data as never)

describe('tokenize', () => {
  it('drops stopwords and short words but keeps numerals', () => {
    expect(tokenize('We need help finding a site for my business in 2026')).toEqual(['site', 'business', '2026'])
  })
  it('keeps an all-stopword query', () => {
    expect(tokenize('help')).toEqual(['help'])
  })
  it('normalises apostrophes and markup', () => {
    expect(norm('<b>Don’t</b> stop')).toBe('dont stop')
  })
})

describe('rank', () => {
  it('puts the service above a regional asset with the same words', () => {
    const results = rank(entries, 'site selection', 5)
    expect(results[0]).toMatchObject({ kind: 'service', title: 'Site Selection' })
    expect(results.map((r) => r.kind)).toContain('asset')
  })

  it('matches built-in phrases when staff have written none', () => {
    const results = rank(entries, 'start a business', 10)
    expect(results[0]!.title).toBe('Start-Up Help')
    expect(results[0]!.matched).toContain('start a business')
  })

  it('finds a service by a staff-written phrase and reports which one matched', () => {
    const [top] = rank(entries, 'funding for my plant', 3)
    expect(top).toMatchObject({ kind: 'service', title: 'Incentives & Capital' })
    expect(top!.matched).toContain('funding for my plant')
  })

  it('finds a journey by its phrases, and a partner by theirs', () => {
    expect(rank(entries, 'move my company', 3)[0]).toMatchObject({ kind: 'journey' })
    expect(rank(entries, 'glass makers', 3)[0]).toMatchObject({ kind: 'partner', title: 'Corning Chamber' })
  })

  it('weights a whole-word hit above a hit inside a longer word', () => {
    const a = rank(
      [{ kind: 'page', title: 'Plan', url: '/a', haystacks: [{ text: 'plan', weight: 4 }] }],
      'plan',
      1,
    )[0]!
    const b = rank(
      [{ kind: 'page', title: 'Planet', url: '/b', haystacks: [{ text: 'planet', weight: 4 }] }],
      'plan',
      1,
    )[0]!
    expect(a.score).toBeGreaterThan(b.score)
  })

  it('returns nothing for nonsense and for an empty query', () => {
    expect(rank(entries, 'zxqvbnm wplk', 5)).toEqual([])
    expect(rank(entries, '   ', 5)).toEqual([])
  })

  it('never leaks the hidden index fields', () => {
    const [top] = rank(entries, 'site selection', 1)
    expect(Object.keys(top!)).not.toContain('haystacks')
    expect(Object.keys(top!)).not.toContain('context')
  })

  it('honours the limit', () => {
    expect(rank(entries, 'site selection tioga', 1)).toHaveLength(1)
  })
})

describe('index content', () => {
  it('lists services with their partners as context and links to the finder', () => {
    const s = entries.find((e) => e.kind === 'service' && e.title === 'Site Selection')!
    expect(s.url).toBe('/partners?need=site-selection')
    expect(s.context).toContain('Tioga County EDP')
    expect(s.need).toBe('I need help finding a site for my business')
  })
  it('keeps staff need lines over the built-in one', () => {
    expect(entries.find((e) => e.title === 'Incentives & Capital')!.need).toBe('Show me the money')
  })
  it('keeps assets small: no context or body', () => {
    const a = entries.find((e) => e.kind === 'asset')!
    expect(a.context).toBeUndefined()
    expect(a.haystacks).toHaveLength(2)
  })
})

describe('suggest and related', () => {
  it('completes from titles and phrases', () => {
    expect(suggest(entries, 'reloc')).toContain('relocate')
    expect(suggest(entries, 'x')).toEqual([])
  })
  it('finds related rows and never the page itself or assets', () => {
    const out = related(entries, '/partners?need=site-selection', 5)
    expect(out.every((r) => r.url !== '/partners?need=site-selection' && r.kind !== 'asset')).toBe(true)
    expect(related(entries, '/nowhere')).toEqual([])
  })
})

describe('groupResults', () => {
  it('groups by type, best group first, with caps', () => {
    const results = rank(entries, 'site selection tioga', 40)
    const groups = groupResults(results, 20)
    expect(new Set(groups.map((g) => g.kind)).size).toBe(groups.length)
    expect(groups[0]!.results[0]!.score).toBeGreaterThanOrEqual(groups.at(-1)!.results[0]!.score)
  })
  it('caps a long tail of one type', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      kind: 'asset' as const,
      title: `A${i}`,
      url: '/',
      score: 30 - i,
    }))
    expect(groupResults(many, 40)[0]!.results).toHaveLength(3)
  })
  it('caps the whole response', () => {
    const mixed = ['service', 'partner', 'event'].flatMap((kind) =>
      Array.from({ length: 5 }, (_, i) => ({ kind: kind as 'service', title: `${kind}${i}`, url: '/', score: 10 - i })),
    )
    expect(groupResults(mixed, 7).flatMap((g) => g.results)).toHaveLength(7)
  })
})

describe('shared helpers', () => {
  it('slugs service names', () => {
    expect(serviceSlug('Incentives & Capital')).toBe('incentives-capital')
    expect(serviceSlug('Talent Connection / Workforce')).toBe('talent-connection-workforce')
  })
  it('asks only for question-like queries', () => {
    expect(isAskable('incentives')).toBe(false)
    expect(isAskable('how do I start a business')).toBe(true)
    expect(isAskable('grants?')).toBe(false)
    expect(isAskable('what grants exist?')).toBe(true)
  })
})
