/**
 * The Getting started card's state (docs/manage-guides-plan.md §6), pure so Vitest reaches it without Nuxt.
 * useGuideProgress() (composables) wires it to `localStorage`; ManageWelcome renders it.
 *
 * Two kinds of row:
 *   - from data the overview already has, true on any device: `profile` (`me.firstName`), `first-submission` (items);
 *   - "opened once", kept on this device: the page (or guide) the row is about was opened at least once.
 * The card is retired when the person closes it ("Hide this") or every row that isn't optional is done.
 *
 * Storage: one versioned key per user id, `{ closed, opened }`. Anything unreadable counts as a fresh start, and a
 * missing or throwing `localStorage` is never an error (private windows, blocked storage, the server).
 */
import type { GettingStartedId, GettingStartedRow, GuideReader, GuideSlug } from '#shared/guides'
import { canRead, gettingStarted, guide } from '#shared/guides'

export const GUIDE_PROGRESS_VERSION = 1

export interface GuideProgress {
  /** "Hide this" was pressed. */
  readonly closed: boolean
  /** The "opened once" rows done on this device. */
  opened: readonly GettingStartedId[]
}

export const emptyGuideProgress = (): GuideProgress => ({ closed: false, opened: [] })

/** The storage key for one person: versioned, so a later shape starts fresh instead of misreading this one. */
export const guideProgressKey = (userId: string) => `portal-guides:v${GUIDE_PROGRESS_VERSION}:${userId}`

const IDS: readonly GettingStartedId[] = [
  'profile',
  'first-submission',
  'organization-page',
  'connect-calendar',
  'review-queue',
  'read-review',
]

/** The rows whose done-ness is "opened once" on this device (the rest come from the overview's data). */
export const OPENED_ROWS: readonly GettingStartedId[] = [
  'organization-page',
  'connect-calendar',
  'review-queue',
  'read-review',
]

/** Stored text as progress; anything missing, malformed or from another version is a fresh start. */
export function parseGuideProgress(raw: string | null | undefined): GuideProgress {
  if (!raw) return emptyGuideProgress()
  try {
    const value = JSON.parse(raw) as { closed?: unknown; opened?: unknown }
    if (!value || typeof value !== 'object') return emptyGuideProgress()
    const opened = Array.isArray(value.opened)
      ? IDS.filter((id) => OPENED_ROWS.includes(id) && (value.opened as unknown[]).includes(id))
      : []
    return { closed: value.closed === true, opened }
  } catch {
    return emptyGuideProgress()
  }
}

export const serializeGuideProgress = (p: GuideProgress) => JSON.stringify({ closed: p.closed, opened: p.opened })

/** Progress with a row marked opened (unchanged, same object, if it already was or the row isn't an "opened" one). */
export function markGuideRowOpened(p: GuideProgress, id: GettingStartedId): GuideProgress {
  if (!OPENED_ROWS.includes(id) || p.opened.includes(id)) return p
  return { ...p, opened: IDS.filter((x) => x === id || p.opened.includes(x)) }
}

export const closeGuideProgress = (p: GuideProgress): GuideProgress => (p.closed ? p : { ...p, closed: true })

/**
 * The "opened once" row a visit to this path completes, or null. Any organization's page counts (the person may act
 * for several); /manage/review and its pages count as opening the queue; the review guide counts as reading it.
 */
export function guideRowForPath(path: string): GettingStartedId | null {
  const p = path.split(/[?#]/)[0]!.replace(/\/+$/, '')
  if (/^\/manage\/partner\/\d+$/.test(p)) return 'organization-page'
  if (/^\/manage\/partner\/\d+\/integrations$/.test(p)) return 'connect-calendar'
  if (p === '/manage/review' || p.startsWith('/manage/review/')) return 'review-queue'
  if (p === '/manage/help/review-queue') return 'read-review'
  return null
}

/** The "opened once" row reading a guide completes, wherever it is read (the Help page or the help sheet), or null. */
export function guideRowForGuide(slug: GuideSlug): GettingStartedId | null {
  return slug === 'review-queue' ? 'read-review' : null
}

/** What the overview already knows, for the rows that come from data. */
export interface GuideFacts {
  /** The person's first name (from `me`): set means they added their name. */
  firstName?: string | null
  /** How many submissions the overview lists for them. */
  items: number
}

export interface WelcomeRow extends GettingStartedRow {
  done: boolean
  /** The row's guide, when this person may read it (a stub or a guide above their role: no link). */
  guideTitle: string | null
}

export function guideRowDone(id: GettingStartedId, facts: GuideFacts, p: GuideProgress): boolean {
  if (id === 'profile') return !!facts.firstName?.trim()
  if (id === 'first-submission') return facts.items > 0
  return p.opened.includes(id)
}

/** The card's rows for this person, each with whether it is done and the guide it may link to. */
export function welcomeRows(who: GuideReader, facts: GuideFacts, p: GuideProgress): WelcomeRow[] {
  return gettingStarted(who).map((row) => {
    const g = guide(row.guide)
    return { ...row, done: guideRowDone(row.id, facts, p), guideTitle: g && canRead(g, who) ? g.title : null }
  })
}

/** Whether the card is gone for good: closed, or every row that isn't optional is done. */
export function welcomeRetired(rows: readonly WelcomeRow[], p: GuideProgress): boolean {
  if (p.closed) return true
  const required = rows.filter((r) => !r.optional)
  return required.length > 0 && required.every((r) => r.done)
}

/** The bits of `Storage` used here, so tests pass a fake (or one that throws). */
export type GuideStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** The browser's localStorage, or null where it can't be reached (the server, blocked storage). */
export function browserGuideStorage(): GuideStorage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
  } catch {
    return null
  }
}

export function loadGuideProgress(storage: GuideStorage | null, userId: string): GuideProgress {
  try {
    return parseGuideProgress(storage?.getItem(guideProgressKey(userId)))
  } catch {
    return emptyGuideProgress()
  }
}

/** Writes progress; false when it couldn't be kept (no storage, quota, blocked). Never throws. */
export function saveGuideProgress(storage: GuideStorage | null, userId: string, p: GuideProgress): boolean {
  if (!storage) return false
  try {
    storage.setItem(guideProgressKey(userId), serializeGuideProgress(p))
    return true
  } catch {
    return false
  }
}

export function clearGuideProgress(storage: GuideStorage | null, userId: string): void {
  try {
    storage?.removeItem(guideProgressKey(userId))
  } catch {
    // Nothing to clear where storage can't be reached.
  }
}

/** Marks a row opened in storage (read, change, write: another tab's progress is kept). Returns the new progress. */
export function recordGuideRowOpened(
  storage: GuideStorage | null,
  userId: string,
  id: GettingStartedId,
): GuideProgress {
  const before = loadGuideProgress(storage, userId)
  const after = markGuideRowOpened(before, id)
  if (after !== before) saveGuideProgress(storage, userId, after)
  return after
}
