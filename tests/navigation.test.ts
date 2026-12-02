import { describe, expect, it } from 'vitest'
import { headerItems, isActivePath, moreItems, navRank, toolbarItems, visibleNav } from '../shared/utils/navigation'

describe('navigation', () => {
  it('hides Rebuilding So-Tier until its flag is on', () => {
    expect(visibleNav({}).some((i) => i.to === '/rebuilding-so-tier')).toBe(false)
    expect(visibleNav({ rebuilding: true }).some((i) => i.to === '/rebuilding-so-tier')).toBe(true)
  })

  it('keeps the toolbar to four tabs and puts the rest under More', () => {
    expect(toolbarItems()).toHaveLength(4)
    expect(toolbarItems().length + moreItems().length).toBe(visibleNav().length)
    expect(headerItems().some((i) => i.to === '/')).toBe(false)
  })

  it('matches sections by prefix, and Home only exactly', () => {
    expect(isActivePath('/partners', '/partners/abc')).toBe(true)
    expect(isActivePath('/', '/partners')).toBe(false)
    expect(navRank('/events')).toBeGreaterThan(navRank('/discover-southern-tier')!)
    expect(navRank('/styleguide')).toBeNull()
  })
})
