/**
 * The /manage guides (docs/manage-guides-plan.md): one typed set, shown in Help (/manage/help), from the page a guide is
 * about (the help button) and from the first-visit card. Pure: no Nuxt, so Vitest reaches every rule.
 *
 *   guidesFor(who)          the guides this person may read, in GUIDE_SLUGS order (stubs left out)
 *   guide(slug)             one guide, or null (unknown slug or stub)
 *   canRead(guide, who)     whether this person may read it (audience)
 *   guideForPath(path, who) the guide for a /manage page (§5's map), or null
 *   gettingStarted(who)     the first-visit checklist's rows (§6), data only
 *
 * `who` is a GuideReader: `guideReader(me, org)` builds it from useManage().
 */
import { isManageKind, type ManageKind } from '../utils/manage'
import type {
  Guide,
  GuideAudience,
  GuideBlock,
  GuidePath,
  GuideReader,
  GuideSection,
  GuideSlug,
  GuideTopic,
} from './types'
import { GUIDE_SLUGS, GUIDE_TOPICS } from './types'
import welcome from './content/welcome'
import submitEvent from './content/submit-event'
import submitListing from './content/submit-listing'
import submitPodcast from './content/submit-podcast'
import featuredSpot from './content/featured-spot'
import photosAndFiles from './content/photos-and-files'
import returnedItems from './content/returned-items'
import yourProfile from './content/your-profile'
import organizationPage from './content/organization-page'
import organizationContent from './content/organization-content'
import connectCalendar from './content/connect-calendar'
import reviewQueue from './content/review-queue'
import reviewImported from './content/review-imported'
import people from './content/people'
import organizationStatus from './content/organization-status'
import activity from './content/activity'

export * from './types'

/** Every guide, stubs included, in GUIDE_SLUGS order. */
export const GUIDES: readonly Guide[] = [
  welcome,
  submitEvent,
  submitListing,
  submitPodcast,
  featuredSpot,
  photosAndFiles,
  returnedItems,
  yourProfile,
  organizationPage,
  organizationContent,
  connectCalendar,
  reviewQueue,
  reviewImported,
  people,
  organizationStatus,
  activity,
]

/** A guide with no sections is a stub: hidden everywhere until it is written. */
export const isStub = (g: Guide) => g.sections.length === 0

const BY_SLUG = new Map<string, Guide>(GUIDES.map((g) => [g.slug, g]))

export function isGuideSlug(value: unknown): value is GuideSlug {
  return typeof value === 'string' && (GUIDE_SLUGS as readonly string[]).includes(value)
}

/** One written guide by slug; null for an unknown slug or a stub. Says nothing about who may read it. */
export function guide(slug: string): Guide | null {
  const g = BY_SLUG.get(slug)
  return g && !isStub(g) ? g : null
}

/** Whether a reader is in an audience. Staff count as owners of every organization; admins are staff. */
export function inAudience(audience: GuideAudience | undefined, who: GuideReader): boolean {
  const staff = !!who.staff || !!who.admin
  switch (audience ?? 'everyone') {
    case 'everyone':
      return true
    case 'partner':
      return staff || !!who.org
    case 'owner':
      return staff || (!!who.org && who.orgRole === 'owner')
    case 'staff':
      return staff
    case 'admin':
      return !!who.admin
  }
}

/** Whether this person may read a guide (a stub is never readable). */
export function canRead(g: Guide, who: GuideReader): boolean {
  return !isStub(g) && inAudience(g.audience, who)
}

/** The guides this person may read, in GUIDE_SLUGS order. */
export function guidesFor(who: GuideReader): Guide[] {
  return GUIDES.filter((g) => canRead(g, who))
}

/** Guides split by topic, in GUIDE_TOPICS order, empty topics left out (the Help index's groups). */
export function guidesByTopic(guides: readonly Guide[]): { topic: GuideTopic; guides: Guide[] }[] {
  return GUIDE_TOPICS.map((topic) => ({ topic, guides: guides.filter((g) => g.topic === topic) })).filter(
    (t) => t.guides.length > 0,
  )
}

/** Whether a guide matches the Help filter (title and summary, every word, any order, case ignored). */
export function matchesGuide(g: Guide, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = `${g.title} ${g.summary}`.toLowerCase()
  return words.every((w) => hay.includes(w))
}

/** The sections of a guide this person sees (a section may be for a narrower audience). */
export function sectionsFor(g: Guide, who: GuideReader): GuideSection[] {
  return g.sections.filter((s) => inAudience(s.audience, who))
}

/** The Related rows this person sees: guides they may read, never the guide itself. */
export function relatedFor(g: Guide, who: GuideReader): Guide[] {
  return g.related.flatMap((slug) => {
    const r = guide(slug)
    return r && r.slug !== g.slug && canRead(r, who) ? [r] : []
  })
}

/** The placeholder for the reader's current organization in a guide's paths. */
export const ORG_TOKEN = ':org'

/** A guide path made real for this reader (`:org` filled in), or null when it needs an organization they don't have. */
export function guideHref(to: GuidePath, who: GuideReader): string | null {
  if (!to.includes(ORG_TOKEN)) return to
  return who.org ? to.replace(ORG_TOKEN, String(who.org)) : null
}

/** A link block made real for this reader: where it goes, or null when it is left out. */
export function linkHref(block: Extract<GuideBlock, { type: 'link' }>, who: GuideReader): string | null {
  if ('to' in block) return guideHref(block.to, who)
  const target = guide(block.guide)
  return target && canRead(target, who) ? `/manage/help/${target.slug}` : null
}

/** Text split at `**label**` tokens, for rendering without a parser: `strong` parts are a control's name. */
export function inlineParts(text: string): { text: string; strong: boolean }[] {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => ({ text: part, strong: i % 2 === 1 }))
    .filter((p) => p.text !== '')
}

// ── The page-to-guide map (§5) ──────────────────────────────────────────────────────────────────────────────────

const KIND_GUIDE: Record<ManageKind, GuideSlug> = {
  event: 'submit-event',
  business: 'submit-listing',
  podcast: 'submit-podcast',
  promotion: 'featured-spot',
  story: 'organization-content',
  opportunity: 'organization-content',
}

/**
 * The guide slug for a /manage path, stubs and audience ignored (the raw map); null for a page without one (Help
 * itself, the invitation page, anything outside /manage).
 */
export function guideSlugForPath(path: string): GuideSlug | null {
  const p = path.split(/[?#]/)[0]!.replace(/\/+$/, '') || '/'
  if (p === '/manage') return 'welcome'
  if (p === '/manage/new') return 'welcome'
  const kind = p.match(/^\/manage\/new\/([^/]+)$/)?.[1] ?? p.match(/^\/manage\/items\/([^/]+)\/[^/]+$/)?.[1]
  if (kind) return isManageKind(kind) ? KIND_GUIDE[kind] : null
  if (/^\/manage\/partner\/[^/]+\/integrations$/.test(p)) return 'connect-calendar'
  if (/^\/manage\/partner\/[^/]+$/.test(p)) return 'organization-page'
  if (p === '/manage/review' || p.startsWith('/manage/review/')) return 'review-queue'
  if (p === '/manage/people') return 'people'
  if (p === '/manage/activity') return 'activity'
  if (p === '/manage/profile') return 'your-profile'
  return null
}

/** The guide for a /manage page that this person may read, or null (no guide, a stub, or not for them). */
export function guideForPath(path: string, who: GuideReader): Guide | null {
  const slug = guideSlugForPath(path)
  const g = slug ? guide(slug) : null
  return g && canRead(g, who) ? g : null
}

/** The page each guide is about: the guide page's closing "next step" (the reverse of the map above). */
export const GUIDE_PAGE: Record<GuideSlug, { to: GuidePath; label: string }> = {
  welcome: { to: '/manage', label: 'Go to the overview' },
  'submit-event': { to: '/manage/new/event', label: 'Submit an event' },
  'submit-listing': { to: '/manage/new/business', label: 'Add a business listing' },
  'submit-podcast': { to: '/manage/new/podcast', label: 'Submit an episode' },
  'featured-spot': { to: '/manage/new/promotion', label: 'Ask for a featured spot' },
  'photos-and-files': { to: '/manage/new', label: 'Submit something' },
  'returned-items': { to: '/manage', label: 'Go to the overview' },
  'your-profile': { to: '/manage/profile', label: 'Open your profile' },
  'organization-page': { to: '/manage/partner/:org', label: 'Open your organization’s page' },
  'organization-content': { to: '/manage/partner/:org', label: 'Open your organization’s page' },
  'connect-calendar': { to: '/manage/partner/:org/integrations', label: 'Open integrations' },
  'review-queue': { to: '/manage/review', label: 'Open the review queue' },
  'review-imported': { to: '/manage/review', label: 'Open the review queue' },
  people: { to: '/manage/people', label: 'Open People' },
  'organization-status': { to: '/manage/people', label: 'Open People' },
  activity: { to: '/manage/activity', label: 'Open Activity' },
}

/** The page a guide is about, made real for this reader, or null (it needs an organization they don't have). */
export function guidePage(g: Guide, who: GuideReader): { to: string; label: string } | null {
  const page = GUIDE_PAGE[g.slug]
  const to = guideHref(page.to, who)
  return to ? { to, label: page.label } : null
}

// ── Getting started (§6)────────────────────────────────────────────────────────────────────────────────────────

export type GettingStartedId =
  'profile' | 'first-submission' | 'organization-page' | 'connect-calendar' | 'review-queue' | 'read-review'

export interface GettingStartedRow {
  id: GettingStartedId
  label: string
  /** The page the row opens, made real for this reader. */
  to: string
  /** The guide the row names. */
  guide: GuideSlug
  /** Shown as optional (connecting a calendar). */
  optional?: boolean
}

/**
 * The first-visit checklist for this person, in order: everyone's two rows, then the organization's (partners), or
 * staff's (staff skip the organization rows, which keeps the list to three or four). Whether a row is done is the
 * card's business (from data the page has, or "opened once" kept on the device).
 */
export function gettingStarted(who: GuideReader): GettingStartedRow[] {
  const rows: GettingStartedRow[] = [
    { id: 'profile', label: 'Add your name and photo', to: '/manage/profile', guide: 'your-profile' },
    { id: 'first-submission', label: 'Send your first submission', to: '/manage/new', guide: 'submit-event' },
  ]
  if (inAudience('staff', who)) {
    rows.push(
      { id: 'review-queue', label: 'Open the review queue', to: '/manage/review', guide: 'review-queue' },
      { id: 'read-review', label: 'Read how review works', to: '/manage/help/review-queue', guide: 'review-queue' },
    )
    return rows
  }
  if (who.org) {
    rows.push({
      id: 'organization-page',
      label: 'Check your organization’s page',
      to: `/manage/partner/${who.org}`,
      guide: 'organization-page',
    })
    if (who.orgRole === 'owner') {
      rows.push({
        id: 'connect-calendar',
        label: 'Connect your calendar',
        to: `/manage/partner/${who.org}/integrations`,
        guide: 'connect-calendar',
        optional: true,
      })
    }
  }
  return rows
}

/** A GuideReader from useManage()'s `me` and `org`. */
export function guideReader(
  me: { staff?: boolean; admin?: boolean } | null | undefined,
  org: { id: number; role: 'owner' | 'editor' } | null | undefined,
): GuideReader {
  return { staff: !!me?.staff, admin: !!me?.admin, org: org?.id ?? null, orgRole: org?.role ?? null }
}
