import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { GUIDE_MOCK_ROUTES, PUBLIC_ROUTES } from './routes'

// WCAG 2.x A and AA through axe, signed out, light and dark. The page has to be settled first (fonts, fetches).
const SCHEMES = ['light', 'dark'] as const

async function axe(page: Page, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
  const { violations } = await (include ? builder.include(include) : builder).analyze()
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)
}

for (const scheme of SCHEMES) {
  test.describe(`axe, ${scheme}`, () => {
    // /styleguide is a hidden, noindex page that shows both themes side by side; its nested-theme previews are a known
    // contrast gap (docs/known-issues.md), so it is checked by the smoke tests only.
    for (const route of [...PUBLIC_ROUTES.filter((r) => r.path !== '/styleguide'), ...GUIDE_MOCK_ROUTES]) {
      test(`${route.name} (${route.path})`, async ({ page }) => {
        await page.addInitScript((s) => localStorage.setItem('portal-color-mode', s), scheme)
        await page.goto(route.path)
        await page.waitForLoadState('networkidle')
        expect(await axe(page)).toEqual([])
      })
    }

    // The help button's guide, open over a mock page: the bottom sheet on a phone, the dialog from md.
    for (const width of [375, 1280]) {
      test(`help sheet open at ${width}px (/styleguide-frame/review)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 812 })
        await page.addInitScript((s) => localStorage.setItem('portal-color-mode', s), scheme)
        await page.goto('/styleguide-frame/review')
        await page.waitForLoadState('networkidle')
        await page.getByRole('button', { name: 'How this page works' }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await page.waitForTimeout(500)
        expect(await axe(page, '[role="dialog"]')).toEqual([])
      })
    }
  })
}
