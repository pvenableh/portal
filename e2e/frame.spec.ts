import { expect, test, type Page } from '@playwright/test'
import { go, LABS, settled, VIEWPORTS, type Lab } from './frame'

// The /manage content column's height across page changes, on /styleguide-frame: ManageFrame with the real nested
// <NuxtPage> and mock pages (short, tall and slow, growing after load, a segmented control), since /manage itself needs
// a signed-in person. After every navigation settles the column must hold exactly the current page, in the flow, with
// nothing left of the slide (no pinned page, no held height, no transition classes), and the footer must sit below the
// page's content, during the slide as well as after it. Pages are shown again with the same element when you return to
// them, so the checks go back and forth more than once. (Where the window lands: frame-scroll.spec.ts.)

/** Records, after every paint, how far the footer's top is above the bottom of the page coming in (> 0 is overlap). */
async function startSampling(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __overlap: number; __sampling: boolean }
    w.__overlap = -Infinity
    w.__sampling = true
    const tick = () => {
      const frame = document.querySelector('[data-page-frame]')
      const footer = document.querySelector('footer')
      if (frame && footer) {
        const current = [...frame.children].filter((c) => !/(slide|page)-leave/.test(c.className))
        for (const c of current)
          w.__overlap = Math.max(w.__overlap, c.getBoundingClientRect().bottom - footer.getBoundingClientRect().top)
      }
      if (w.__sampling) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

async function stopSampling(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __overlap: number; __sampling: boolean }
    w.__sampling = false
    return w.__overlap
  })
}

async function expectClean(page: Page, labPage: string) {
  const s = await page.evaluate(() => {
    const frame = document.querySelector<HTMLElement>('[data-page-frame]')!
    const footer = document.querySelector('footer')!
    const kids = [...frame.children] as HTMLElement[]
    return {
      pages: kids.map((k) => k.dataset.labPage),
      classes: kids.flatMap((k) => k.className.match(/(slide|page)-\S+/g) ?? []),
      inline: kids.map((k) => k.getAttribute('style') ?? ''),
      frameStyle: frame.getAttribute('style') ?? '',
      sliding: frame.hasAttribute('data-page-sliding'),
      anchor: document.documentElement.style.overflowAnchor,
      gap: footer.getBoundingClientRect().top - kids[0]!.getBoundingClientRect().bottom,
      contentInFrame: frame.getBoundingClientRect().bottom - kids[0]!.getBoundingClientRect().bottom,
    }
  })
  expect(s.pages).toEqual([labPage])
  expect(s.classes).toEqual([])
  expect(s.inline).toEqual([''])
  expect(s.frameStyle).toBe('')
  expect(s.sliding).toBe(false)
  expect(s.anchor, 'scroll anchoring back on').toBe('')
  expect(s.gap).toBeGreaterThanOrEqual(0)
  expect(s.contentInFrame).toBeGreaterThanOrEqual(0)
}

for (const motion of ['no-preference', 'reduce'] as const) {
  for (const vp of VIEWPORTS) {
    test.describe(`manage frame height, ${vp.name}, motion ${motion}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height }, reducedMotion: motion })

      test('links and history, short and tall, the footer stays under the page', async ({ page }) => {
        await page.goto('/styleguide-frame')
        await settled(page)
        const steps: Array<[string, () => Promise<unknown>, Lab]> = [
          ['short to tall', () => go(page, 'Review'), 'Review'],
          ['tall to short', () => go(page, 'Overview'), 'Overview'],
          ['short to tall again', () => go(page, 'Review'), 'Review'],
          ['to a page that grows', () => go(page, 'Submit'), 'Submit'],
          ['to tabs', () => go(page, 'Tabs'), 'Tabs'],
          ['back', () => page.goBack(), 'Submit'],
          ['back', () => page.goBack(), 'Review'],
          ['forward', () => page.goForward(), 'Submit'],
          ['to overview', () => go(page, 'Overview'), 'Overview'],
        ]
        for (const [what, step, lab] of steps) {
          await test.step(what, async () => {
            await startSampling(page)
            await step()
            await settled(page)
            expect(await stopSampling(page), 'footer over the incoming page').toBeLessThanOrEqual(1)
            await expectClean(page, LABS[lab])
          })
        }
      })

      test('a page whose content changes height in place', async ({ page }) => {
        await page.goto('/styleguide-frame')
        await settled(page)
        // Twice, so the second visit shows the page's element again.
        for (const lab of ['Tabs', 'Review', 'Tabs'] as const) {
          await go(page, lab)
          await settled(page)
        }
        for (const tab of ['Tall', 'Short', 'Tall']) {
          await page.getByRole('radio', { name: tab }).click()
          await page.waitForTimeout(300)
          await expectClean(page, 'tabs')
        }
      })

      test('fast taps and interrupted slides leave one page in the flow', async ({ page }) => {
        await page.goto('/styleguide-frame')
        await settled(page)
        for (const lab of ['Review', 'Overview', 'Submit', 'Review', 'Tabs', 'Review'] as const) {
          await go(page, lab)
          await page.waitForTimeout(80)
        }
        await settled(page)
        await expectClean(page, 'review')
        await go(page, 'Overview')
        await page.waitForTimeout(150)
        await page.goBack()
        await page.waitForTimeout(100)
        await page.goForward()
        await settled(page)
        await expectClean(page, 'overview')
        await go(page, 'Review')
        await settled(page)
        await expectClean(page, 'review')
      })
    })
  }
}
