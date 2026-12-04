/**
 * The /manage guides' content model (docs/manage-guides-plan.md §3). A guide is a short page of sections; a section is a
 * heading and blocks. Text is plain, with one inline token: `**label**` for a control's or page's name, rendered as
 * <strong> by ManageGuide (no markdown, no v-html). Pure types: no Nuxt.
 */

/** Every guide's slug (§4). One file per slug in `shared/guides/content/`. */
export const GUIDE_SLUGS = [
  'welcome',
  'submit-event',
  'submit-listing',
  'submit-podcast',
  'featured-spot',
  'photos-and-files',
  'returned-items',
  'your-profile',
  'organization-page',
  'organization-content',
  'connect-calendar',
  'review-queue',
  'review-imported',
  'people',
  'organization-status',
  'activity',
] as const
export type GuideSlug = (typeof GUIDE_SLUGS)[number]

/**
 * Who a guide (or one of its sections) is for, lowest to highest. `partner`: anyone who acts for an organization (owner
 * or editor). `owner`: an organization's owners. SO-TIER staff count as owners of every organization (they manage any
 * organization's connections); admins are staff.
 */
export const GUIDE_AUDIENCES = ['everyone', 'partner', 'owner', 'staff', 'admin'] as const
export type GuideAudience = (typeof GUIDE_AUDIENCES)[number]

/** The Help index's groups, in display order. */
export const GUIDE_TOPICS = [
  'Start here',
  'Submitting',
  'Your organization',
  'Reviewing',
  'People and activity',
] as const
export type GuideTopic = (typeof GUIDE_TOPICS)[number]

/**
 * A link inside a guide: a /manage path. `/manage/partner/:org` stands for the reader's current organization and is
 * filled in by `guideHref` (a link that needs it is left out for someone without one).
 */
export type GuidePath = `/manage${string}`

export interface GuideStep {
  /** One action, second person. `**label**` marks a control's name. */
  text: string
  /** A lucide icon name without the `lucide:` prefix: the icon the screen shows beside that control. */
  icon?: string
  /** The page the step happens on. */
  to?: GuidePath
}

export interface GuideFact {
  label: string
  value: string
}

export type GuideBlock =
  | { type: 'p'; text: string }
  | { type: 'steps'; steps: GuideStep[] }
  | { type: 'note'; tone: 'info' | 'caution'; text: string }
  | { type: 'facts'; facts: GuideFact[] }
  /** A row that opens a /manage page. */
  | { type: 'link'; label: string; to: GuidePath; icon?: string }
  /** A row that opens another guide (left out when the reader can't see it, or it is a stub). */
  | { type: 'link'; label: string; guide: GuideSlug; icon?: string }

export interface GuideSection {
  heading: string
  blocks: GuideBlock[]
  /** Only these readers see the section (default: everyone who sees the guide). */
  audience?: GuideAudience
}

export interface Guide {
  slug: GuideSlug
  /** Sentence case, the Help row's title. */
  title: string
  /** One sentence under the title. */
  summary: string
  audience: GuideAudience
  topic: GuideTopic
  /** Reading time, whole minutes (at most 2). */
  minutes: number
  /** Empty: a stub, hidden everywhere until it is written. */
  sections: GuideSection[]
  /** Other guides shown as "Related" rows at the foot of the guide page. */
  related: GuideSlug[]
}

/**
 * What a guide needs to know about the person reading it. The same shape as `manageNav()`'s argument, plus the role
 * they hold in the current organization. Build it from `useManage()` with `guideReader(me, org)`.
 */
export interface GuideReader {
  staff?: boolean
  admin?: boolean
  /** The organization they are working in (null or absent: they act for none). */
  org?: number | null
  /** Their role in that organization. */
  orgRole?: 'owner' | 'editor' | null
}
