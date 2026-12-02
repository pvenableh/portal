import { describe, expect, it } from 'vitest'
import {
  PROMOTION_FIELDS,
  groupPromotions,
  isLive,
  safeUrl,
  todayInNewYork,
  toPublicPromotion,
  type PromotionRow,
} from '../../server/utils/promotions'

const row = (over: Partial<PromotionRow> = {}): PromotionRow => ({
  id: 'a',
  status: 'published',
  title: 'Tioga Chamber',
  kind: 'chamber',
  placement: 'discover_featured',
  ...over,
})

describe('which featured spots are live', () => {
  it('shows only published rows', () => {
    for (const status of ['draft', 'in_review', 'archived', undefined]) {
      expect(isLive(row({ status }), '2026-12-02')).toBe(false)
    }
    expect(isLive(row(), '2026-12-02')).toBe(true)
  })

  it('treats both dates as inclusive and optional', () => {
    expect(isLive(row({ starts_on: '2026-12-02', ends_on: '2026-12-02' }), '2026-12-02')).toBe(true)
    expect(isLive(row({ starts_on: '2026-12-03' }), '2026-12-02')).toBe(false)
    expect(isLive(row({ ends_on: '2026-12-01' }), '2026-12-02')).toBe(false)
    expect(isLive(row({ starts_on: '2026-12-01T00:00:00', ends_on: null }), '2026-12-02')).toBe(true)
  })

  it('reads "today" in New York, not UTC', () => {
    expect(todayInNewYork(new Date('2026-12-03T03:30:00Z'))).toBe('2026-12-02')
  })
})

describe('what is exposed', () => {
  it('never carries submitter, status or stamp fields, nor asks Directus for them', () => {
    const dirty = row({ id: 'x', ...({ submitted_by: 'user-1', user_created: 'u', date_created: 'd' } as object) })
    const out = toPublicPromotion(dirty)!
    expect(Object.keys(out).sort()).toEqual([
      'blurb',
      'by',
      'endsOn',
      'id',
      'image',
      'kind',
      'linkLabel',
      'linkUrl',
      'startsOn',
      'title',
    ])
    expect(JSON.stringify(PROMOTION_FIELDS)).not.toMatch(/submitted_by|user_|status|date_/)
  })

  it('strips markup, caps lengths and keeps only web links', () => {
    const out = toPublicPromotion(row({ blurb: '<p>Hello <b>there</b></p>', link_url: 'javascript:alert(1)' }))!
    expect(out.blurb).toBe('Hello there')
    expect(out.linkUrl).toBeNull()
    expect(safeUrl('example.org/a')).toBe('https://example.org/a')
    expect(safeUrl('data:text/html,x')).toBeNull()
    expect(toPublicPromotion(row({ blurb: 'x'.repeat(500) }))!.blurb!.length).toBe(280)
  })

  it('drops rows without a title and falls back to kind "other"', () => {
    expect(toPublicPromotion(row({ title: '  ' }))).toBeNull()
    expect(toPublicPromotion(row({ kind: 'nonsense' }))!.kind).toBe('other')
  })

  it('takes the partner name only', () => {
    expect(toPublicPromotion(row({ partner: { partner: 'Tioga Chamber' } }))!.by).toBe('Tioga Chamber')
    expect(toPublicPromotion(row({ partner: 12 }))!.by).toBeNull()
  })
})

describe('grouping by placement', () => {
  it('splits and orders by staff sort, unsorted last', () => {
    const rows = [
      row({ id: 'late', sort: null }),
      row({ id: 'second', sort: 2 }),
      row({ id: 'first', sort: 1 }),
      row({ id: 'spot', placement: 'discover_spotlight' }),
      row({ id: 'ended', ends_on: '2026-01-01' }),
      row({ id: 'draft', status: 'in_review' }),
      row({ id: 'elsewhere', placement: 'home_hero' }),
    ]
    const out = groupPromotions(rows, '2026-12-02')
    expect(out.featured.map((p) => p.id)).toEqual(['first', 'second', 'late'])
    expect(out.spotlight.map((p) => p.id)).toEqual(['spot'])
  })

  it('is empty when nothing is live', () => {
    expect(groupPromotions([], '2026-12-02')).toEqual({ featured: [], spotlight: [] })
  })
})
