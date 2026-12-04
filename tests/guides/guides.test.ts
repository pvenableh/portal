// The /manage guides (shared/guides, docs/manage-guides-plan.md). Later sessions keep these green (§8): every slug
// exists, every link is a real manage route, every related slug exists, every workspace entry has a guide, nobody reads
// above their role, no guide is a stub, and navigation labels come from nav().
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  GUIDES,
  GUIDE_AUDIENCES,
  GUIDE_PAGE,
  GUIDE_SLUGS,
  GUIDE_TOPICS,
  type Guide,
  type GuideAudience,
  type GuidePath,
  type GuideReader,
  canRead,
  gettingStarted,
  guide,
  guideForPath,
  guideHref,
  guideReader,
  guideSlugForPath,
  guidesByTopic,
  guidesFor,
  inAudience,
  inlineParts,
  isStub,
  linkHref,
  matchesGuide,
  relatedFor,
  sectionsFor,
} from '../../shared/guides'
import { MANAGE_NAV, manageNav } from '../../shared/utils/navigation'
import { STATUS_LABEL, isManageKind } from '../../shared/utils/manage'

const READERS: Record<string, GuideReader> = {
  member: {},
  editor: { org: 7, orgRole: 'editor' },
  owner: { org: 7, orgRole: 'owner' },
  staff: { staff: true },
  admin: { staff: true, admin: true },
}
/** The highest audience each reader may read (the audiences are ordered lowest to highest). */
const TOP: Record<string, GuideAudience> = {
  member: 'everyone',
  editor: 'partner',
  owner: 'owner',
  staff: 'staff',
  admin: 'admin',
}
const rank = (a: GuideAudience) => GUIDE_AUDIENCES.indexOf(a)

/** A written guide for tests that need one while most are stubs. */
const written = (audience: GuideAudience): Guide => ({
  ...GUIDES[0]!,
  slug: 'people',
  audience,
  sections: [{ heading: 'One', blocks: [{ type: 'p', text: 'Text.' }] }],
  related: [],
})

// ── The routes under app/pages/manage, as patterns ─────────────────────────────────────────────────────────────

const PAGES = fileURLToPath(new URL('../../app/pages/manage', import.meta.url))
function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pageFiles(join(dir, e.name)) : e.name.endsWith('.vue') ? [join(dir, e.name)] : [],
  )
}
const ROUTES = pageFiles(PAGES).map((file) => {
  const parts = relative(PAGES, file)
    .replace(/\.vue$/, '')
    .split(sep)
    .filter((p) => p !== 'index')
  return ['manage', ...parts]
})

/** Whether a guide path is a real /manage page (`:org` and ids fill a dynamic segment; a kind must be a real kind). */
function isManageRoute(path: string): boolean {
  const segs = path.replace(/^\//, '').replace(/\/$/, '').split('/')
  return ROUTES.some(
    (route) =>
      route.length === segs.length &&
      route.every((r, i) => {
        if (r === '[kind]') return isManageKind(segs[i])
        if (r === '[slug]' && route[1] === 'help') return (GUIDE_SLUGS as readonly string[]).includes(segs[i]!)
        if (/^\[.+\]$/.test(r)) return segs[i] !== ''
        return r === segs[i]
      }),
  )
}

/** Every /manage path a guide, its next step or the checklist points at. */
function guidePaths(): { where: string; to: string }[] {
  const out: { where: string; to: string }[] = []
  for (const g of GUIDES) {
    for (const s of g.sections) {
      for (const b of s.blocks) {
        if (b.type === 'steps') b.steps.forEach((st) => st.to && out.push({ where: g.slug, to: st.to }))
        if (b.type === 'link' && 'to' in b) out.push({ where: g.slug, to: b.to })
      }
    }
    out.push({ where: `${g.slug} (next step)`, to: GUIDE_PAGE[g.slug].to })
  }
  for (const who of Object.values(READERS)) {
    gettingStarted(who).forEach((r) => out.push({ where: `gettingStarted ${r.id}`, to: r.to }))
  }
  return out
}

/** Every piece of text a guide shows. */
function guideText(g: Guide): string[] {
  return [
    g.title,
    g.summary,
    ...g.sections.flatMap((s) => [
      s.heading,
      ...s.blocks.flatMap((b) => {
        switch (b.type) {
          case 'p':
          case 'note':
            return [b.text]
          case 'steps':
            return b.steps.map((st) => st.text)
          case 'facts':
            return b.facts.flatMap((f) => [f.label, f.value])
          case 'link':
            return [b.label]
        }
      }),
    ]),
  ]
}

describe('guides: content', () => {
  it('has one guide per slug in §4, each in its own file, in order', () => {
    expect(GUIDE_SLUGS).toHaveLength(16)
    expect(GUIDES.map((g) => g.slug)).toEqual([...GUIDE_SLUGS])
    for (const slug of GUIDE_SLUGS) {
      expect(existsSync(fileURLToPath(new URL(`../../shared/guides/content/${slug}.ts`, import.meta.url)))).toBe(true)
    }
  })

  it('gives every guide a title, a summary, a known audience and topic, and two minutes at most', () => {
    for (const g of GUIDES) {
      expect(g.title, g.slug).toMatch(/^[A-Z]/)
      expect(g.summary, g.slug).toMatch(/[.!?]$/)
      expect(GUIDE_AUDIENCES, g.slug).toContain(g.audience)
      expect(GUIDE_TOPICS, g.slug).toContain(g.topic)
      expect(Number.isInteger(g.minutes) && g.minutes >= 1 && g.minutes <= 2, g.slug).toBe(true)
      for (const s of g.sections) {
        expect(s.blocks.length, `${g.slug}: ${s.heading}`).toBeGreaterThan(0)
        if (s.audience) expect(rank(s.audience), `${g.slug}: ${s.heading}`).toBeGreaterThan(rank(g.audience))
      }
    }
  })

  it('keeps every related slug and guide link real, and never points a guide at itself', () => {
    for (const g of GUIDES) {
      for (const slug of g.related) {
        expect(GUIDE_SLUGS, g.slug).toContain(slug)
        expect(slug, g.slug).not.toBe(g.slug)
      }
      for (const s of g.sections) {
        for (const b of s.blocks) if (b.type === 'link' && 'guide' in b) expect(GUIDE_SLUGS, g.slug).toContain(b.guide)
      }
    }
  })

  it('points every link, next step and checklist row at a real manage page', () => {
    for (const { where, to } of guidePaths()) expect(isManageRoute(to), `${where}: ${to}`).toBe(true)
    // The check itself rejects pages that don't exist.
    expect(isManageRoute('/manage/nowhere')).toBe(false)
    expect(isManageRoute('/manage/new/spaceship')).toBe(false)
    expect(isManageRoute('/manage/partner/:org/integrations')).toBe(true)
  })

  it('uses a real lucide icon wherever a guide names one', () => {
    const require = createRequire(import.meta.url)
    const { icons, aliases } = require('@iconify-json/lucide/icons.json') as {
      icons: Record<string, unknown>
      aliases?: Record<string, unknown>
    }
    const known = (name: string) => name in icons || name in (aliases ?? {})
    for (const g of GUIDES) {
      for (const s of g.sections) {
        for (const b of s.blocks) {
          if (b.type === 'steps')
            b.steps.forEach((st) => st.icon && expect(known(st.icon), `${g.slug}: ${st.icon}`).toBe(true))
          if (b.type === 'link' && b.icon) expect(known(b.icon), `${g.slug}: ${b.icon}`).toBe(true)
        }
      }
    }
    expect(known('life-buoy')).toBe(true)
  })

  it('keeps to the voice: no “simply” or “just”, and nothing about the back office', () => {
    for (const g of GUIDES) {
      for (const text of guideText(g)) {
        // The filler words are banned in prose; a control's own name (`**Just me**`) is what the screen says.
        const prose = text.replace(/\*\*(.+?)\*\*/g, '')
        expect(prose, g.slug).not.toMatch(/\b(simply|just)\b/i)
        expect(text, g.slug).not.toMatch(/\b(directus|tokens?|polic(y|ies)|studio)\b/i)
        // `**` tokens come in pairs.
        expect((text.match(/\*\*/g) ?? []).length % 2, `${g.slug}: ${text}`).toBe(0)
      }
    }
  })

  it('writes welcome in full, as the pattern', () => {
    const w = guide('welcome')!
    expect(w).not.toBeNull()
    expect(w.sections.length).toBeGreaterThan(2)
    expect(w.audience).toBe('everyone')
    expect(w.topic).toBe('Start here')
  })

  it('has no stubs', () => {
    expect(GUIDES.filter(isStub).map((g) => g.slug)).toEqual([])
  })

  it('takes navigation labels from nav(), never typed out', () => {
    // A bold name that matches a navigation label must come from nav() or navShort(), so renaming the entry renames it
    // in every guide. These name something else on screen that happens to share the word.
    const elsewhere = new Set([
      'returned-items:Review', // the item page's "Review" heading
      'organization-page:People', // the organization page's People tab
      'your-profile:People',
    ])
    const labels = new Set(MANAGE_NAV.flatMap((i) => [i.label, i.short ?? i.label]))
    for (const slug of GUIDE_SLUGS) {
      const source = readFileSync(
        fileURLToPath(new URL(`../../shared/guides/content/${slug}.ts`, import.meta.url)),
        'utf8',
      )
      for (const [, name] of source.matchAll(/\*\*([^*$]+?)\*\*/g)) {
        if (labels.has(name!) && !elsewhere.has(`${slug}:${name}`))
          expect.fail(`${slug}: **${name}** is a navigation label; use nav()`)
      }
    }
  })

  it('names every item status the way the screen does', () => {
    // welcome's status table: each status label the lists show (plus "Returned", a draft with a note), nothing else.
    const table = guide('welcome')!
      .sections.flatMap((s) => s.blocks)
      .find((b) => b.type === 'facts' && b.facts.some((f) => f.label === 'Draft'))
    expect(table?.type).toBe('facts')
    const labels = table!.type === 'facts' ? table!.facts.map((f) => f.label) : []
    expect(new Set(labels)).toEqual(new Set([...Object.values(STATUS_LABEL), 'Returned']))
  })
})

describe('guides: who reads what', () => {
  it('never gives anyone a guide above their role', () => {
    for (const [name, who] of Object.entries(READERS)) {
      for (const g of guidesFor(who))
        expect(rank(g.audience), `${name}: ${g.slug}`).toBeLessThanOrEqual(rank(TOP[name]!))
      for (const a of GUIDE_AUDIENCES) expect(inAudience(a, who), `${name}: ${a}`).toBe(rank(a) <= rank(TOP[name]!))
    }
  })

  it('hides stubs everywhere and finds written guides by slug', () => {
    expect(guide('nope')).toBeNull()
    for (const g of GUIDES.filter(isStub)) {
      expect(guide(g.slug)).toBeNull()
      expect(canRead(g, READERS.admin!)).toBe(false)
      for (const who of Object.values(READERS)) expect(guidesFor(who)).not.toContain(g)
    }
    expect(guidesFor({}).map((g) => g.slug)).toContain('welcome')
  })

  it('checks a written guide against its audience', () => {
    expect(canRead(written('staff'), READERS.owner!)).toBe(false)
    expect(canRead(written('staff'), READERS.staff!)).toBe(true)
    expect(canRead(written('owner'), READERS.editor!)).toBe(false)
    expect(canRead(written('owner'), READERS.staff!)).toBe(true)
    expect(canRead(written('admin'), READERS.staff!)).toBe(false)
  })

  it('shows narrower sections only to their readers', () => {
    const w = guide('welcome')!
    const headings = (who: GuideReader) => sectionsFor(w, who).map((s) => s.heading)
    expect(headings(READERS.member!)).not.toContain('For SO-TIER staff')
    expect(headings(READERS.member!)).not.toContain('Your organization’s page is different')
    expect(headings(READERS.editor!)).toContain('Your organization’s page is different')
    expect(headings(READERS.staff!)).toContain('For SO-TIER staff')
    expect(headings(READERS.staff!)).not.toContain('For admins')
    expect(headings(READERS.admin!)).toContain('For admins')
  })

  it('builds a reader from useManage', () => {
    expect(guideReader(null, null)).toEqual({ staff: false, admin: false, org: null, orgRole: null })
    expect(guideReader({ staff: true, admin: false }, { id: 3, role: 'owner' })).toEqual({
      staff: true,
      admin: false,
      org: 3,
      orgRole: 'owner',
    })
  })
})

describe('guides: pages', () => {
  it('maps every workspace entry to a guide (Help itself aside)', () => {
    for (const item of manageNav({ staff: true, admin: true, org: 7 })) {
      if (item.to === '/manage/help') continue
      expect(guideSlugForPath(item.to), item.to).not.toBeNull()
    }
    expect(MANAGE_NAV.find((i) => i.to === '/manage/help')).toMatchObject({
      label: 'Help',
      icon: 'life-buoy',
      group: 'You',
    })
  })

  it('follows the map in §5', () => {
    expect(guideSlugForPath('/manage')).toBe('welcome')
    expect(guideSlugForPath('/manage/')).toBe('welcome')
    expect(guideSlugForPath('/manage/new/event')).toBe('submit-event')
    expect(guideSlugForPath('/manage/new/business?x=1')).toBe('submit-listing')
    expect(guideSlugForPath('/manage/items/podcast/12')).toBe('submit-podcast')
    expect(guideSlugForPath('/manage/items/promotion/3')).toBe('featured-spot')
    expect(guideSlugForPath('/manage/new/story')).toBe('organization-content')
    expect(guideSlugForPath('/manage/items/opportunity/9')).toBe('organization-content')
    expect(guideSlugForPath('/manage/partner/4')).toBe('organization-page')
    expect(guideSlugForPath('/manage/partner/4/integrations')).toBe('connect-calendar')
    expect(guideSlugForPath('/manage/review')).toBe('review-queue')
    expect(guideSlugForPath('/manage/review/event/12')).toBe('review-queue')
    expect(guideSlugForPath('/manage/people')).toBe('people')
    expect(guideSlugForPath('/manage/activity')).toBe('activity')
    expect(guideSlugForPath('/manage/profile')).toBe('your-profile')
    expect(guideSlugForPath('/manage/help')).toBeNull()
    expect(guideSlugForPath('/manage/help/welcome')).toBeNull()
    expect(guideSlugForPath('/manage/join')).toBeNull()
    expect(guideSlugForPath('/manage/new/spaceship')).toBeNull()
    expect(guideSlugForPath('/partners')).toBeNull()
  })

  it('gives a page a guide only when it is written and the person may read it', () => {
    expect(guideForPath('/manage', READERS.member!)?.slug).toBe('welcome')
    // A stub: no guide (and so no help button) until it is written.
    expect(guideForPath('/manage/profile', READERS.member!)?.slug).toBe('your-profile')
    expect(guideForPath('/manage/help', READERS.admin!)).toBeNull()
  })

  it('fills in the reader’s organization and drops links that need one', () => {
    const to: GuidePath = '/manage/partner/:org/integrations'
    expect(guideHref(to, READERS.owner!)).toBe('/manage/partner/7/integrations')
    expect(guideHref(to, READERS.member!)).toBeNull()
    expect(guideHref('/manage/new', READERS.member!)).toBe('/manage/new')
    expect(linkHref({ type: 'link', label: 'x', guide: 'welcome' }, READERS.member!)).toBe('/manage/help/welcome')
    expect(linkHref({ type: 'link', label: 'x', guide: 'review-queue' }, READERS.member!)).toBeNull()
    expect(relatedFor(guide('welcome')!, READERS.admin!).every((g) => !isStub(g))).toBe(true)
  })
})

describe('guides: help index and text', () => {
  it('groups by topic in order and filters on title and summary', () => {
    const all = GUIDES.filter((g) => inAudience(g.audience, READERS.admin!))
    expect(guidesByTopic(all).map((t) => t.topic)).toEqual([...GUIDE_TOPICS])
    const w = guide('welcome')!
    expect(matchesGuide(w, '')).toBe(true)
    expect(matchesGuide(w, 'REVIEW works')).toBe(true)
    expect(matchesGuide(w, 'calendar')).toBe(false)
  })

  it('splits **label** tokens without a parser', () => {
    expect(inlineParts('Tap **Send for review** now.')).toEqual([
      { text: 'Tap ', strong: false },
      { text: 'Send for review', strong: true },
      { text: ' now.', strong: false },
    ])
    expect(inlineParts('**New**')).toEqual([{ text: 'New', strong: true }])
    expect(inlineParts('<b>no html</b>')).toEqual([{ text: '<b>no html</b>', strong: false }])
  })
})

describe('guides: getting started', () => {
  it('gives everyone two rows, and partners and staff their own', () => {
    const ids = (who: GuideReader) => gettingStarted(who).map((r) => r.id)
    expect(ids(READERS.member!)).toEqual(['profile', 'first-submission'])
    expect(ids(READERS.editor!)).toEqual(['profile', 'first-submission', 'organization-page'])
    expect(ids(READERS.owner!)).toEqual(['profile', 'first-submission', 'organization-page', 'connect-calendar'])
    expect(ids(READERS.staff!)).toEqual(['profile', 'first-submission', 'review-queue', 'read-review'])
    expect(ids({ staff: true, org: 7, orgRole: 'owner' })).toHaveLength(4)
    expect(gettingStarted(READERS.owner!).find((r) => r.id === 'connect-calendar')).toMatchObject({
      to: '/manage/partner/7/integrations',
      optional: true,
    })
  })
})
