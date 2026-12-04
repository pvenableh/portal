import { expect, test, type Page } from '@playwright/test'
import { VIEWPORTS } from './frame'

// The /manage guides' three surfaces (docs/manage-guides-plan.md §5, §6) on the /styleguide-frame mock pages, since
// /manage itself needs a signed-in person: the Help index and its filter, a guide page, the help button's sheet (a bottom
// sheet on phones, a dialog from md), and the Getting started card with its on-device progress.

/** Loaded and hydrated: the mock pages read the reader from the address and progress from this device after mount. */
async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

const lab = (page: Page, name: string) => page.locator(`[data-lab-page="${name}"]`)

for (const vp of VIEWPORTS) {
  test.describe(`guides, ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    test('the Help index lists guides by topic, and the filter narrows them', async ({ page }) => {
      await open(page, '/styleguide-frame/help?as=admin')
      const help = lab(page, 'help')
      const topics = help.locator('section h2')
      await expect(topics).toHaveText([
        'Start here',
        'Submitting',
        'Your organization',
        'Reviewing',
        'People and activity',
      ])
      const rows = help.locator('section li a')
      const all = await rows.count()
      expect(all).toBe(16)

      await help.getByRole('searchbox', { name: 'Filter guides' }).fill('calendar')
      await expect(rows).not.toHaveCount(all)
      await expect(help.getByRole('link', { name: /Connect your calendar/ })).toBeVisible()
      await expect(help.getByRole('link', { name: /Welcome to Manage/ })).toHaveCount(0)

      await help.getByRole('searchbox', { name: 'Filter guides' }).fill('zzzz nothing')
      await expect(help.getByText('No guides match')).toBeVisible()
      await help.getByRole('button', { name: 'Clear filter' }).click()
      await expect(rows).toHaveCount(all)
    })

    test('a member’s Help index leaves out what is above their role', async ({ page }) => {
      await open(page, '/styleguide-frame/help?as=member')
      const help = lab(page, 'help')
      await expect(help.locator('section h2')).toHaveText(['Start here', 'Submitting'])
      await expect(help.getByRole('link', { name: /The review queue/ })).toHaveCount(0)
    })

    test('a guide page renders its sections for the reader, and Related rows', async ({ page }) => {
      await open(page, '/styleguide-frame/help-guide?slug=welcome&as=staff')
      const guide = lab(page, 'help-guide')
      await expect(guide.getByRole('heading', { level: 1, name: 'Welcome to Manage' })).toBeVisible()
      await expect(guide.getByRole('heading', { level: 2, name: 'How review works' })).toBeVisible()
      await expect(guide.getByRole('heading', { level: 2, name: 'For SO-TIER staff' })).toBeVisible()
      await expect(guide.getByRole('heading', { level: 2, name: 'For admins' })).toHaveCount(0)

      const related = guide.locator('section', { has: page.getByRole('heading', { level: 2, name: 'Related' }) })
      await expect(related.getByRole('link')).not.toHaveCount(0)
      await related.getByRole('link', { name: /The review queue/ }).click()
      await expect(guide.getByRole('heading', { level: 1, name: 'The review queue' })).toBeVisible()
    })

    test('the help button opens the page’s guide, takes focus, and Escape gives it back', async ({ page }) => {
      await open(page, '/styleguide-frame/review')
      const button = lab(page, 'review').getByRole('button', { name: 'How this page works' })
      await expect(button).toBeVisible()
      await button.click()

      const dialog = page.getByRole('dialog', { name: 'The review queue' })
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('heading', { level: 3, name: 'Decide one item' })).toBeVisible()
      await expect(dialog.getByRole('link', { name: 'Open in Help' })).toHaveAttribute(
        'href',
        /\/styleguide-frame\/help-guide\?slug=review-queue/,
      )
      await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true)

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(button).toBeFocused()
    })
  })

  test.describe(`getting started, ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    const ROWS = {
      member: ['Add your name', 'Send your first submission'],
      editor: ['Add your name', 'Send your first submission', 'Check your organization’s page'],
      owner: ['Add your name', 'Send your first submission', 'Check your organization’s page', 'Connect your calendar'],
      staff: ['Add your name', 'Send your first submission', 'Open the review queue', 'Read how review works'],
    } as const

    for (const [as, labels] of Object.entries(ROWS)) {
      test(`the card's rows for ${as}`, async ({ page }) => {
        await open(page, `/styleguide-frame?welcome=${as}`)
        const card = page.getByRole('region', { name: 'Getting started' })
        await expect(card).toBeVisible()
        const rows = card.getByRole('listitem')
        await expect(rows).toHaveCount(labels.length)
        for (const [i, label] of labels.entries()) await expect(rows.nth(i)).toContainText(label)
        if (as === 'owner') await expect(rows.nth(3)).toContainText('Optional')
      })
    }

    test('a row marks itself done and stays done after a reload', async ({ page }) => {
      await open(page, '/styleguide-frame?welcome=editor')
      const card = page.getByRole('region', { name: 'Getting started' })
      const row = card.getByRole('button', { name: /Check your organization’s page/ })
      await expect(row).toContainText('not done yet')
      await row.click()
      await expect(row).toContainText(', done')

      await page.reload()
      await page.waitForLoadState('networkidle')
      await expect(
        page.getByRole('region', { name: 'Getting started' }).getByRole('button', { name: /organization’s page/ }),
      ).toContainText(', done')
    })

    test('“Hide this” closes the card, and it stays closed after a reload', async ({ page }) => {
      await open(page, '/styleguide-frame?welcome=member')
      const card = page.getByRole('region', { name: 'Getting started' })
      await expect(card).toBeVisible()
      await card.getByRole('button', { name: 'Hide this' }).click()
      await expect(card).toHaveCount(0)

      await page.reload()
      await page.waitForLoadState('networkidle')
      await expect(lab(page, 'overview').getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Getting started' })).toHaveCount(0)
    })
  })
}
