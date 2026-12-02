import { expect, test, type Page } from '@playwright/test'
import { PUBLIC_ROUTES } from './routes'

/** Fails on uncaught page errors and failed first-party requests; third-party noise (map tiles, embeds) is ignored. */
function watch(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('response', (r) => {
    const url = new URL(r.url())
    if (r.status() >= 500 && url.origin === new URL(page.url() || 'http://localhost').origin) problems.push(`${r.status()} ${url.pathname}`)
  })
  return problems
}

test.describe('public pages render', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.name} (${route.path})`, async ({ page }) => {
      const problems = watch(page)
      const res = await page.goto(route.path)
      expect(res?.status()).toBe(200)
      await expect(page.locator('main, #page-container').first()).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      if ('heading' in route) await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText(route.heading)
      // Nothing may push the page wider than the window.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
      expect(problems).toEqual([])
    })
  }
})

test.describe('detail pages', () => {
  test('a partner opens from the finder', async ({ page }) => {
    await page.goto('/partners')
    const link = page.locator('a[href^="/partners/"]').first()
    await expect(link).toBeVisible()
    const href = await link.getAttribute('href')
    const res = await page.goto(href!)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('a development opportunity opens from the list', async ({ page }) => {
    await page.goto('/development-opportunities')
    const link = page.locator('a[href^="/development-opportunities/"]').first()
    await expect(link).toBeVisible()
    const res = await page.goto((await link.getAttribute('href'))!)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('a podcast episode that does not exist is the branded 404', async ({ page }) => {
    const res = await page.goto('/rebuilding-so-tier/podcast/no-such-episode')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})

test.describe('search and finder', () => {
  test('API: "site selection" returns the service and partners', async ({ request }) => {
    const res = await request.get('/api/search?q=site%20selection')
    expect(res.ok()).toBe(true)
    const { results } = await res.json()
    expect(results[0]).toMatchObject({ kind: 'service', title: 'Site Selection' })
    expect(results.filter((r: { kind: string }) => r.kind === 'partner').length).toBeGreaterThan(0)
  })

  test('the search page shows the service and partners for "site selection"', async ({ page }) => {
    await page.goto('/search?q=site+selection')
    await expect(page.getByText('Site Selection').first()).toBeVisible()
    await expect(page.locator('a[href^="/partners/"]').first()).toBeVisible()
  })

  test('the search dialog opens with the keyboard and closes with Escape', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('ControlOrMeta+k')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('combobox').or(dialog.getByRole('searchbox')).or(dialog.locator('input')).first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('the finder with one service lists 13 partners', async ({ page }) => {
    await page.goto('/partners?need=site-selection')
    await expect(page.getByRole('status').filter({ hasText: /13 partners offering Site Selection/ })).toBeVisible()
    await expect(page.locator('a[href^="/partners/"]')).toHaveCount(13)
  })
})

test.describe('access and errors', () => {
  test('/manage sends a signed-out visitor to sign in', async ({ page }) => {
    await page.goto('/manage')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fmanage|\/login\?redirect=\/manage/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('/api/manage answers 401 without a session', async ({ request }) => {
    const res = await request.get('/api/manage/me')
    expect([401, 403]).toContain(res.status())
  })

  test('an unknown path is a 404 with the branded page', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: /home/i }).first()).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()
  })

  test('robots.txt and the sitemap keep private areas out', async ({ request }) => {
    const robots = await request.get('/robots.txt')
    expect(robots.ok()).toBe(true)
    expect(await robots.text()).toContain('Disallow: /manage')
    const map = await request.get('/sitemap.xml')
    expect(map.ok()).toBe(true)
    const xml = await map.text()
    expect(xml).toContain('/partners')
    expect(xml).not.toContain('/manage')
    expect(xml).not.toContain('/styleguide')
  })
})

test.describe('shell at every width, signed out', () => {
  for (const width of [320, 375, 414, 600, 767, 768, 800, 1024, 1280, 1440]) {
    test(`${width}px: no horizontal overflow, header inside the window`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('banner')).toBeVisible()
      const m = await page.evaluate(() => {
        const header = document.querySelector('header.fixed')!.getBoundingClientRect()
        const clipped = [...document.querySelectorAll('header.fixed a, header.fixed button')].filter((e) => {
          const r = e.getBoundingClientRect()
          return r.width > 0 && (r.right > header.right + 0.5 || r.left < header.left - 0.5)
        })
        return { page: document.documentElement.scrollWidth - window.innerWidth, clipped: clipped.map((e) => e.textContent?.trim()) }
      })
      expect(m.page).toBeLessThanOrEqual(0)
      expect(m.clipped).toEqual([])
    })
  }
})
