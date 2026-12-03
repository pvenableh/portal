import { expect, test, type Page } from '@playwright/test'
import { go, measure, scrollWindow, settled, VIEWPORTS, type Lab } from './frame'

// Where the window lands in the /manage frame, on /styleguide-frame (the real ManageFrame, ManageNav and nested
// <NuxtPage>; /manage itself needs a signed-in person). See utils/pageScroll.ts and utils/pageSlide.ts.
//
// - A new page (strip, rail, any link) lands at its top: its title right under the chrome, the strip stuck where it was
//   (below lg the window goes to the spot where the strip has just stuck, not 0) and nothing moving before the old page
//   has left: neither the chrome nor the leaving page jumps.
// - Back and forward restore the saved spot.
// - An in-page tab or filter brings the content it changed back into view when the window is past it (the page's top
//   for a control near the top), and leaves the window alone otherwise. Instant under reduced motion.
// - Fast taps and a navigation started mid-slide still end at the top.

/** The title sits right under the chrome: in view, not more than the page's own top spacing below it. */
async function expectAtTop(page: Page, lab: string) {
  const m = await measure(page)
  expect(m.page).toBe(lab)
  expect(m.title - m.chrome, `title under the chrome (${JSON.stringify(m)})`).toBeGreaterThanOrEqual(0)
  expect(m.title - m.chrome, `title right under the chrome (${JSON.stringify(m)})`).toBeLessThanOrEqual(48)
  return m
}

/**
 * Records, after every frame is drawn, the strip's and the rail's top and the leaving page's title, from now until
 * `stopWatching`. Returns how far each moved from where it was at the start (the leaving page only while it is there).
 */
async function startWatching(page: Page, leaving: string) {
  await page.evaluate((leaving) => {
    const w = window as unknown as { __moved: Record<string, number>; __watching: boolean }
    const strip = document.querySelector<HTMLElement>('nav[data-page-chrome]')
    const rail = document.querySelector<HTMLElement>('aside nav[aria-label="Manage"]')
    const title = document.querySelector(`[data-lab-page="${leaving}"] h1`)
    const top = (el: Element | null) => (el?.getClientRects().length ? el.getBoundingClientRect().top : null)
    const start = { strip: top(strip), rail: top(rail), leaving: top(title) }
    w.__moved = { strip: 0, rail: 0, leaving: 0 }
    w.__watching = true
    const read = () => {
      const now = { strip: top(strip), rail: top(rail), leaving: title?.isConnected ? top(title) : null }
      for (const key of ['strip', 'rail', 'leaving'] as const) {
        const a = start[key]
        const b = now[key]
        if (a !== null && b !== null) w.__moved[key] = Math.max(w.__moved[key]!, Math.abs(b - a))
      }
    }
    // After the frame's own callbacks (the slide's landing runs in one), so what is read is what was drawn.
    const tick = () => {
      setTimeout(read, 0)
      if (w.__watching) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, leaving)
}

async function stopWatching(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __moved: Record<string, number>; __watching: boolean }
    w.__watching = false
    return w.__moved
  })
}

/** Scrolls so that `selector`'s top is `offset` px below the chrome (negative: hidden above it). */
async function placeUnderChrome(page: Page, selector: string, offset: number) {
  const y = await page.evaluate(
    ([selector, offset]) => {
      const el = document.querySelector(selector as string)!
      const strip = document.querySelector<HTMLElement>('nav[data-page-chrome]')
      const header = document.querySelector('header.fixed')!
      // The chrome once it has settled: the strip stuck under the header, the header compact once scrolled.
      const stuck = strip?.getClientRects().length
        ? Number.parseFloat(getComputedStyle(strip).top) + strip.offsetHeight
        : 0
      const chrome = Math.max(stuck, header.getBoundingClientRect().bottom - 8)
      return Math.round(el.getBoundingClientRect().top + window.scrollY - chrome - (offset as number))
    },
    [selector, offset] as const,
  )
  await scrollWindow(page, y)
  return y
}

async function tapRadio(page: Page, name: string) {
  const box = (await page.getByRole('radio', { name }).boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

for (const motion of ['no-preference', 'reduce'] as const) {
  for (const vp of VIEWPORTS) {
    test.describe(`manage frame scroll, ${vp.name}, motion ${motion}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height }, reducedMotion: motion })

      test('a new page lands at its top, nothing jumps, and history restores the spot', async ({ page }) => {
        await page.goto('/styleguide-frame/review')
        await settled(page)
        const steps: Array<[Lab, string, string]> = [
          ['Settings', 'review', 'settings'], // tall to tall, the target at the strip's far end
          ['Review', 'settings', 'review'], // to a page that waits for its data
          ['Overview', 'review', 'overview'], // to a short page
        ]
        for (const [to, from, lab] of steps) {
          await test.step(`${from} scrolled down, to ${to}`, async () => {
            if (from !== 'overview') await scrollWindow(page, 900)
            const before = await measure(page)
            await startWatching(page, from)
            await go(page, to)
            await settled(page)
            const moved = await stopWatching(page)
            const after = await expectAtTop(page, lab)
            expect(moved.strip, 'the strip stays put').toBeLessThanOrEqual(1)
            expect(moved.rail, 'the rail stays put').toBeLessThanOrEqual(1)
            expect(moved.leaving, 'the leaving page does not jump').toBeLessThanOrEqual(1)
            if (before.strip !== null) expect(after.strip).toBe(before.strip)
            expect(after.anchor).toBe('')
          })
        }

        await test.step('back restores the saved spot', async () => {
          await page.goBack()
          await settled(page)
          expect((await measure(page)).page).toBe('review')
          expect(Math.abs((await measure(page)).y - 900)).toBeLessThanOrEqual(2)
          await page.goBack()
          await settled(page)
          expect((await measure(page)).page).toBe('settings')
          expect(Math.abs((await measure(page)).y - 900)).toBeLessThanOrEqual(2)
        })
        await test.step('forward restores where that page was left', async () => {
          await page.goForward()
          await settled(page)
          expect((await measure(page)).page).toBe('review')
          expect(Math.abs((await measure(page)).y - 900)).toBeLessThanOrEqual(2)
        })
      })

      test('fast taps and a navigation started mid-slide end at the top', async ({ page }) => {
        await page.goto('/styleguide-frame/review')
        await settled(page)
        await scrollWindow(page, 900)
        for (const lab of ['Settings', 'Tabs', 'Review', 'Settings'] as const) {
          await go(page, lab)
          await page.waitForTimeout(80)
        }
        await settled(page)
        await expectAtTop(page, 'settings')

        await scrollWindow(page, 700)
        await go(page, 'Review')
        await page.waitForTimeout(160)
        await go(page, 'Queue')
        await settled(page)
        await expectAtTop(page, 'queue')
      })

      test('an in-page control near the top brings the page top back, in place or in the address', async ({ page }) => {
        await page.goto('/styleguide-frame/queue')
        await settled(page)
        const top = (await measure(page)).y

        await test.step('segmented control (query string)', async () => {
          await placeUnderChrome(page, '[data-lab-page="queue"] [role="radiogroup"]', 16)
          expect((await measure(page)).y).toBeGreaterThan(top + 10)
          await tapRadio(page, 'Live')
          if (motion === 'reduce') {
            await page.waitForTimeout(120)
            await expectAtTop(page, 'queue')
          }
          await page.waitForTimeout(900)
          await expectAtTop(page, 'queue')
          expect(page.url()).toContain('view=live')
        })

        await test.step('filter chips', async () => {
          await tapRadio(page, 'Waiting')
          await page.waitForTimeout(900)
          await placeUnderChrome(page, '[data-lab-page="queue"] [role="group"]', 16)
          expect((await measure(page)).y).toBeGreaterThan(top + 10)
          const chip = (await page.getByRole('button', { name: 'Events' }).boundingBox())!
          await page.mouse.click(chip.x + chip.width / 2, chip.y + chip.height / 2)
          await page.waitForTimeout(900)
          await expectAtTop(page, 'queue')
          expect(page.url()).toContain('kind=event')
        })
      })

      test('an in-page tab further down brings its content into view, and only when it is past it', async ({
        page,
      }) => {
        await page.goto('/styleguide-frame/tabs')
        await settled(page)
        const control = '[data-lab-tabs]'

        await test.step('above the control: the window stays', async () => {
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.waitForTimeout(300)
          const box = (await page.locator(control).boundingBox())!
          // In the lower part of the window, so the content under it starts on screen.
          await scrollWindow(page, Math.max(0, Math.round(box.y - vp.height * 0.6)))
          const before = (await measure(page)).y
          await tapRadio(page, 'Tall')
          await page.waitForTimeout(900)
          expect((await measure(page)).y).toBe(before)
        })

        await test.step('past it (keyboard, the control under the chrome): back to the control and the content', async () => {
          await page.getByRole('radio', { name: 'Tall' }).focus({ preventScroll: true } as never)
          await placeUnderChrome(page, control, -300)
          await page.keyboard.press('ArrowRight')
          if (motion === 'reduce') await page.waitForTimeout(120)
          else await page.waitForTimeout(900)
          const s = await page.evaluate((control) => {
            const header = document.querySelector('header.fixed')!.getBoundingClientRect().bottom
            const strip = document.querySelector('nav[data-page-chrome]')
            const chrome = Math.max(header, strip?.getClientRects().length ? strip.getBoundingClientRect().bottom : 0)
            return {
              chrome,
              control: document.querySelector(control)!.getBoundingClientRect().top,
              content: document.querySelector('[data-lab-content]')!.getBoundingClientRect().top,
              checked: document.querySelector('[role="radio"][aria-checked="true"]')!.textContent!.trim(),
              // The shorter list can leave too little page to scroll the control all the way up.
              atEnd: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2,
            }
          }, control)
          expect(s.checked).toBe('Short')
          expect(s.control - s.chrome, JSON.stringify(s)).toBeGreaterThanOrEqual(0)
          if (!s.atEnd) expect(s.control - s.chrome, JSON.stringify(s)).toBeLessThanOrEqual(40)
          expect(s.content).toBeLessThan(vp.height)
        })
      })
    })
  }
}

test.describe('manage strip, phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'no-preference' })

  test('the current pill is scrolled into view in the strip', async ({ page }) => {
    await page.goto('/styleguide-frame/settings')
    await settled(page)
    await go(page, 'Overview')
    await settled(page)
    await page.goBack()
    await settled(page)
    const s = await page.evaluate(() => {
      const strip = document.querySelector('nav[data-page-chrome] ul')!.getBoundingClientRect()
      const pill = document.querySelector('nav[data-page-chrome] [aria-current="page"]')!
      const r = pill.getBoundingClientRect()
      return { label: pill.textContent!.trim(), left: r.left - strip.left, right: strip.right - r.right }
    })
    expect(s.label).toBe('Settings')
    expect(s.left).toBeGreaterThanOrEqual(0)
    expect(s.right).toBeGreaterThanOrEqual(0)
  })
})
