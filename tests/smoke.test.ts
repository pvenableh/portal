import { describe, expect, it } from 'vitest'
import { truncateString, slugify } from '../app/utils/strings'
import { destructureDate } from '../app/utils/time'
import { cn } from '../app/utils/cn'

// Smoke test for the plain helpers the pages lean on. Page and server-route checks come with the Playwright smoke
// tests in the QA session.
describe('portal helpers', () => {
  it('truncates long strings and leaves short ones alone', () => {
    expect(truncateString('Southern Tier', 100)).toBe('Southern Tier')
    expect(truncateString('Southern Tier', 8)).toBe('Southern...')
    expect(truncateString(undefined, 8)).toBeUndefined()
  })

  it('slugifies category names for CSS classes', () => {
    expect(slugify('Arts & Entertainment')).toBe('arts-entertainment')
    expect(slugify('Parks / Campgrounds / Trails')).toBe('parks-campgrounds-trails')
  })

  it('splits a date into calendar parts', () => {
    const parts = destructureDate(new Date(2026, 6, 4))
    expect(parts).toMatchObject({ year: 2026, month: 6, day: 4, dayName: 'Saturday', monthName: 'Jul' })
  })

  it('merges Tailwind classes with the last one winning', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4')
  })
})
