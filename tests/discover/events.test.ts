import { describe, expect, it } from 'vitest'
import type { PortalEvent } from '../../shared/directus/rows'
import { filterEvents, groupByMonth, parseDay, todayISO } from '../../app/utils/events'

const ev = (id: number, date: string, over: Partial<PortalEvent> = {}) =>
  ({
    id,
    status: 'published',
    title: `Event ${id}`,
    date,
    time: null,
    location: null,
    category: null,
    county: null,
    partner: null,
    ...over,
  }) as PortalEvent

const events = [
  ev(1, '2026-11-20'),
  ev(2, '2026-12-02', { time: '09:00:00' }),
  ev(3, '2026-12-02', { time: '08:00:00' }),
  ev(4, '2027-01-10', { county: { county: 'Tioga' }, category: 'business', title: 'Tioga Business Breakfast' }),
  ev(5, '2026-12-20', { status: 'in_review' }),
  ev(6, '2026-12-21', { status: 'draft' }),
]

describe('events filters', () => {
  it('hides past events by default and keeps today', () => {
    expect(filterEvents(events, {}, '2026-12-02').map((e) => e.id)).toEqual([3, 2, 4])
  })

  it('never shows in_review or draft events, upcoming or past', () => {
    expect(filterEvents(events, { when: 'upcoming' }, '2026-12-02').some((e) => e.status !== 'published')).toBe(false)
    expect(filterEvents(events, { when: 'past' }, '2030-01-01').map((e) => e.id)).toEqual([4, 2, 3, 1])
  })

  it('shows past events newest first on request', () => {
    expect(filterEvents(events, { when: 'past' }, '2026-12-02').map((e) => e.id)).toEqual([1])
  })

  it('filters by county, category and text', () => {
    expect(filterEvents(events, { county: 'Tioga' }, '2026-12-02').map((e) => e.id)).toEqual([4])
    expect(filterEvents(events, { category: 'business' }, '2026-12-02').map((e) => e.id)).toEqual([4])
    expect(filterEvents(events, { q: 'breakfast tioga' }, '2026-12-02').map((e) => e.id)).toEqual([4])
    expect(filterEvents(events, { county: 'Broome' }, '2026-12-02')).toEqual([])
  })

  it('groups by month in order', () => {
    const groups = groupByMonth(filterEvents(events, {}, '2026-12-02'))
    expect(groups.map((g) => [g.label, g.events.length])).toEqual([
      ['December 2026', 2],
      ['January 2027', 1],
    ])
  })

  it('reads dates without time-zone drift', () => {
    expect(parseDay('2026-12-02').getDate()).toBe(2)
    expect(todayISO(new Date('2026-12-03T03:30:00Z'))).toBe('2026-12-02')
  })
})
