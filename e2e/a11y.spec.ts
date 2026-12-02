import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { PUBLIC_ROUTES } from './routes'

// WCAG 2.x A and AA through axe, signed out, light and dark. The page has to be settled first (fonts, fetches).
const SCHEMES = ['light', 'dark'] as const

for (const scheme of SCHEMES) {
  test.describe(`axe, ${scheme}`, () => {
    // /styleguide is a hidden, noindex page that shows both themes side by side; its nested-theme previews are a known
    // contrast gap (docs/known-issues.md), so it is checked by the smoke tests only.
    for (const route of PUBLIC_ROUTES.filter((r) => r.path !== '/styleguide')) {
      test(`${route.name} (${route.path})`, async ({ page }) => {
        await page.addInitScript((s) => localStorage.setItem('portal-color-mode', s), scheme)
        await page.goto(route.path)
        await page.waitForLoadState('networkidle')
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)
        expect(summary).toEqual([])
      })
    }
  })
}
