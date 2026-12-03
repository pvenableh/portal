import type { Page } from '@playwright/test'

// Helpers for the /styleguide-frame lab (pages/styleguide-frame.vue): ManageFrame with the real ManageNav (sticky strip
// below lg, sticky rail from lg) and the real nested <NuxtPage>. Used by frame.spec.ts and frame-scroll.spec.ts.

export const VIEWPORTS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'desktop', width: 1280, height: 800 },
] as const

export type Lab = 'Overview' | 'Review' | 'Submit' | 'Tabs' | 'Queue' | 'Settings'

/** The lab page's `data-lab-page`, by its label in the navigation. */
export const LABS: Record<Lab, string> = {
  Overview: 'overview',
  Review: 'review',
  Submit: 'submit',
  Tabs: 'tabs',
  Queue: 'queue',
  Settings: 'settings',
}

/**
 * Taps a lab page's entry in the strip or the rail, as a person would: the pill is first brought into view in the strip
 * (a person can't tap one that is off to the side), then clicked where it is, so Playwright never scrolls the window
 * to reach it (that would move the page before the navigation starts).
 */
export async function go(page: Page, label: Lab) {
  const link = page.locator('nav[aria-label="Manage"] a:visible', { hasText: label }).first()
  const moved = await link.evaluate((el) => {
    const strip = el.closest('ul')
    if (!strip || getComputedStyle(strip).overflowX !== 'auto') return false
    const a = el.getBoundingClientRect()
    const s = strip.getBoundingClientRect()
    if (a.left >= s.left && a.right <= s.right) return false
    strip.scrollLeft = (el as HTMLElement).offsetLeft - 16
    return true
  })
  if (moved) await page.waitForTimeout(400)
  const box = (await link.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

/** Waits until no page is moving in the column any more. */
export async function settled(page: Page) {
  await page.waitForFunction(() => {
    const frame = document.querySelector('[data-page-frame]')
    return (
      frame &&
      !frame.hasAttribute('data-page-sliding') &&
      frame.children.length === 1 &&
      ![...frame.children].some((c) => /(slide|page)-/.test(c.className))
    )
  })
  // Late growth (the Submit page's "data") and the strip's own glide land after the transition.
  await page.waitForTimeout(1100)
}

/**
 * Scrolls the window to `y` the way a reader ends up there: down past it, then back up a little, so the strip (which
 * slides away while scrolling down) is back in its place and can be tapped.
 */
export async function scrollWindow(page: Page, y: number) {
  await page.evaluate((y) => window.scrollTo(0, y + 80), y)
  await page.waitForTimeout(150)
  await page.evaluate((y) => window.scrollTo(0, y), y)
  await page.waitForTimeout(700)
}

/** Where things are: the window, the bottom of the chrome at the top, the strip, the page's title and its root. */
export async function measure(page: Page) {
  return page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>('nav[data-page-chrome]')
    const stripOn = !!strip?.getClientRects().length
    const header = document.querySelector('header.fixed')!
    const kid = document.querySelector<HTMLElement>('[data-page-frame] > *')!
    const title = kid.querySelector('h1')!
    const chrome = Math.max(header.getBoundingClientRect().bottom, stripOn ? strip!.getBoundingClientRect().bottom : 0)
    return {
      y: Math.round(window.scrollY),
      chrome: Math.round(chrome),
      strip: stripOn ? Math.round(strip!.getBoundingClientRect().top) : null,
      title: Math.round(title.getBoundingClientRect().top),
      page: kid.dataset.labPage,
      anchor: document.documentElement.style.overflowAnchor,
    }
  })
}
