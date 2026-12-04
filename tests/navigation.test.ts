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

describe('workspace navigation', () => {
  it('shows staff entries to staff, Activity to admins only, Organization with an org', async () => {
    const { manageNav } = await import('../shared/utils/navigation')
    const labels = (w: Parameters<typeof manageNav>[0]) => manageNav(w).map((i) => i.label)
    expect(labels({})).toEqual(['Overview', 'Submit', 'Profile', 'Help'])
    expect(labels({ staff: true })).toEqual(['Overview', 'Submit', 'Review', 'People', 'Profile', 'Help'])
    expect(labels({ staff: true, admin: true })).toEqual([
      'Overview',
      'Submit',
      'Review',
      'People',
      'Activity',
      'Profile',
      'Help',
    ])
    expect(manageNav({ org: 7 })[2]).toMatchObject({ label: 'Page', short: 'Organization', to: '/manage/partner/7' })
    expect(manageNav({ org: 7 })[3]).toMatchObject({ label: 'Integrations', to: '/manage/partner/7/integrations' })
    expect(labels({ org: 7 })).toEqual(['Overview', 'Submit', 'Page', 'Integrations', 'Profile', 'Help'])
  })

  it('groups entries for the rail and marks Review with the queue badge', async () => {
    const { manageNav, manageNavGroups, MANAGE_NAV } = await import('../shared/utils/navigation')
    const groups = (w: Parameters<typeof manageNav>[0]) => manageNavGroups(manageNav(w)).map((g) => g.group)
    expect(groups({})).toEqual(['Work', 'You'])
    expect(groups({ org: 3 })).toEqual(['Work', 'Organization', 'You'])
    expect(groups({ staff: true, org: 3 })).toEqual(['Work', 'Organization', 'Staff', 'You'])
    expect(MANAGE_NAV.filter((i) => i.badge).map((i) => [i.label, i.badge])).toEqual([['Review', 'review']])
    // Groups are contiguous in MANAGE_NAV, so the rail's order matches the strip's and the page-slide order.
    const order = MANAGE_NAV.map((i) => i.group).filter((g, i, all) => all.indexOf(g) === i)
    expect(order).toEqual(['Work', 'Organization', 'Staff', 'You'])
    expect(MANAGE_NAV.map((i) => i.group)).toEqual(
      manageNavGroups(MANAGE_NAV).flatMap((g) => g.items.map((i) => i.group)),
    )
  })

  it('matches Overview exactly and ranks the entries in order', async () => {
    const { isManageActive, manageRank, isWorkspacePath, MANAGE_NAV } = await import('../shared/utils/navigation')
    expect(isManageActive('/manage', '/manage/review')).toBe(false)
    expect(isManageActive('/manage/partner/7', '/manage/partner/9')).toBe(true)
    expect(isManageActive('/manage/review', '/manage/review/event/12')).toBe(true)
    expect(manageRank('/manage/review/event/12')).toBe(manageRank('/manage/review'))
    expect(manageRank('/manage/review')!).toBeGreaterThan(manageRank('/manage/new')!)
    expect(manageRank('/manage/partner/4')!).toBeGreaterThan(manageRank('/manage/new')!)
    // An organization's integrations: its own entry, after the page, before the staff entries.
    expect(isManageActive('/manage/partner/7/integrations', '/manage/partner/9/integrations')).toBe(true)
    expect(isManageActive('/manage/partner/7', '/manage/partner/9/integrations')).toBe(false)
    expect(isManageActive('/manage/partner/7/integrations', '/manage/partner/9')).toBe(false)
    expect(manageRank('/manage/partner/4/integrations')!).toBe(manageRank('/manage/partner/4')! + 1)
    expect(manageRank('/manage/review')!).toBeGreaterThan(manageRank('/manage/partner/4/integrations')!)
    expect(manageRank('/manage/activity')!).toBeGreaterThan(manageRank('/manage/people')!)
    // Help: the last entry, and a guide ranks with it (a guide slides forward from the index).
    expect(manageRank('/manage/help')!).toBe(MANAGE_NAV.length - 1)
    expect(manageRank('/manage/help/welcome')).toBe(manageRank('/manage/help'))
    expect(manageRank('/manage/join')).toBeNull()
    expect(manageRank('/managers')).toBeNull()
    expect(isWorkspacePath('/manage')).toBe(true)
    expect(isWorkspacePath('/manager')).toBe(false)
  })
})

describe('page-slide direction', () => {
  it('follows the site order, the workspace order inside /manage, and parents within a section', async () => {
    const { pageLinkDirection } = await import('../app/utils/pageSlide')
    expect(pageLinkDirection('/events', '/discover-southern-tier')).toBe('forward')
    expect(pageLinkDirection('/discover-southern-tier', '/events')).toBe('back')
    expect(pageLinkDirection('/manage/review', '/manage')).toBe('forward')
    expect(pageLinkDirection('/manage/new', '/manage/review')).toBe('back')
    expect(pageLinkDirection('/manage/review/event/12', '/manage/review')).toBe('forward')
    expect(pageLinkDirection('/manage/review', '/manage/review/event/12')).toBe('back')
    expect(pageLinkDirection('/manage/partner/4/integrations', '/manage/partner/4')).toBe('forward')
    // Into and out of /manage the site's order and parents count (the whole page slides).
    expect(pageLinkDirection('/manage', '/manage/join')).toBe('back')
    expect(pageLinkDirection('/', '/manage')).toBe('back')
  })
})

describe('page-slide distances', () => {
  it('keeps the parallax between whole pages and pushes the old page fully out inside the manage column', async () => {
    const { readFile } = await import('node:fs/promises')
    const css = (await readFile(new URL('../app/assets/css/transitions.css', import.meta.url), 'utf8')).replace(
      /\s+/g,
      ' ',
    )
    // Whole pages: the new page from 100%, the old one to -30% under it.
    expect(css).toContain(
      "[data-page-nav='forward'] .slide-leave-to, [data-page-nav='back'] .slide-enter-from { transform: translate3d(-30%, 0, 0); }",
    )
    // The manage column: both pages the same distance, the window's width below lg (wider than the column and its
    // bleeding content), the column's width from lg (where the slide is clipped to it).
    expect(css).toMatch(/\[data-page-frame\] \{ --frame-push: 100vw; \}/)
    expect(css).toMatch(/@media \(min-width: 64rem\) \{ \[data-page-frame\] \{ --frame-push: 100%; \} \}/)
    expect(css).toContain(
      "[data-page-nav='forward'] [data-page-frame] > .slide-leave-to, [data-page-nav='back'] [data-page-frame] > .slide-enter-from { transform: translate3d(calc(-1 * var(--frame-push)), 0, 0); }",
    )
    expect(css).toContain(
      "[data-page-nav='forward'] [data-page-frame] > .slide-enter-from, [data-page-nav='back'] [data-page-frame] > .slide-leave-to { transform: translate3d(var(--frame-push), 0, 0); }",
    )
  })
})
