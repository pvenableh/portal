// The Getting started card's state (app/utils/guideProgress.ts, docs/manage-guides-plan.md §6): which rows are done,
// how progress changes, when the card retires, and that storage trouble never throws. Written to hold before and after
// the guides are written (a row's guide link follows guide() and canRead, not a fixed list).
import { describe, expect, it } from 'vitest'
import { canRead, gettingStarted, guide, type GettingStartedId, type GuideReader } from '#shared/guides'
import {
  OPENED_ROWS,
  closeGuideProgress,
  emptyGuideProgress,
  guideProgressKey,
  guideRowDone,
  guideRowForGuide,
  guideRowForPath,
  loadGuideProgress,
  markGuideRowOpened,
  parseGuideProgress,
  recordGuideRowOpened,
  saveGuideProgress,
  clearGuideProgress,
  serializeGuideProgress,
  welcomeRetired,
  welcomeRows,
  type GuideProgress,
  type GuideStorage,
} from '~/utils/guideProgress'

const MEMBER: GuideReader = {}
const EDITOR: GuideReader = { org: 7, orgRole: 'editor' }
const OWNER: GuideReader = { org: 7, orgRole: 'owner' }
const STAFF: GuideReader = { staff: true }
const READERS = { member: MEMBER, editor: EDITOR, owner: OWNER, staff: STAFF }
const NOTHING = { firstName: null, items: 0 }
const EVERYTHING = { firstName: 'Sam', items: 3 }

function memoryStorage(seed: Record<string, string> = {}): GuideStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  }
}
const throwing: GuideStorage = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
  removeItem: () => {
    throw new Error('SecurityError')
  },
}
const withOpened = (...ids: GettingStartedId[]): GuideProgress =>
  ids.reduce((p, id) => markGuideRowOpened(p, id), emptyGuideProgress())

describe('progress state', () => {
  it('starts open with nothing opened', () => {
    expect(emptyGuideProgress()).toEqual({ closed: false, opened: [] })
  })

  it('marks an "opened once" row, once, in a stable order', () => {
    const a = markGuideRowOpened(emptyGuideProgress(), 'read-review')
    const b = markGuideRowOpened(a, 'organization-page')
    expect(b.opened).toEqual(['organization-page', 'read-review'])
    expect(markGuideRowOpened(b, 'organization-page')).toBe(b)
  })

  it('ignores rows that come from data', () => {
    const p = emptyGuideProgress()
    expect(markGuideRowOpened(p, 'profile')).toBe(p)
    expect(markGuideRowOpened(p, 'first-submission')).toBe(p)
  })

  it('closes, and keeps what was opened', () => {
    const p = closeGuideProgress(withOpened('review-queue'))
    expect(p).toEqual({ closed: true, opened: ['review-queue'] })
    expect(closeGuideProgress(p)).toBe(p)
  })

  it('round-trips through its stored text', () => {
    const p = closeGuideProgress(withOpened('connect-calendar', 'organization-page'))
    expect(parseGuideProgress(serializeGuideProgress(p))).toEqual(p)
  })

  it('reads anything unreadable as a fresh start', () => {
    for (const raw of [null, undefined, '', 'nope', '{', 'null', '42', '[]', '{"closed":"yes","opened":"all"}']) {
      expect(parseGuideProgress(raw)).toEqual(emptyGuideProgress())
    }
    expect(parseGuideProgress('{"closed":true,"opened":["profile","bogus","read-review"]}')).toEqual({
      closed: true,
      opened: ['read-review'],
    })
  })

  it('keeps one versioned key per person', () => {
    expect(guideProgressKey('u1')).toBe('portal-guides:v1:u1')
    expect(guideProgressKey('u1')).not.toBe(guideProgressKey('u2'))
  })
})

describe('which visit completes a row', () => {
  it('maps the pages the "opened once" rows are about', () => {
    expect(guideRowForPath('/manage/partner/12')).toBe('organization-page')
    expect(guideRowForPath('/manage/partner/12/')).toBe('organization-page')
    expect(guideRowForPath('/manage/partner/12/integrations')).toBe('connect-calendar')
    expect(guideRowForPath('/manage/review')).toBe('review-queue')
    expect(guideRowForPath('/manage/review?kind=event')).toBe('review-queue')
    expect(guideRowForPath('/manage/review/event/4')).toBe('review-queue')
    expect(guideRowForPath('/manage/help/review-queue')).toBe('read-review')
  })

  it('maps nothing else', () => {
    for (const p of [
      '/manage',
      '/manage/profile',
      '/manage/new/event',
      '/manage/help',
      '/manage/reviewers',
      '/partners/x',
    ]) {
      expect(guideRowForPath(p)).toBeNull()
    }
  })

  it('counts reading the review guide anywhere as reading it', () => {
    expect(guideRowForGuide('review-queue')).toBe('read-review')
    expect(guideRowForGuide('welcome')).toBeNull()
  })

  it('every "opened once" row is reachable from a path', () => {
    const reachable = [
      '/manage/partner/1',
      '/manage/partner/1/integrations',
      '/manage/review',
      '/manage/help/review-queue',
    ].map(guideRowForPath)
    expect([...reachable].sort()).toEqual([...OPENED_ROWS].sort())
  })
})

describe('which rows are done', () => {
  it('takes the profile row from the name and the submission row from the items', () => {
    const p = emptyGuideProgress()
    expect(guideRowDone('profile', { firstName: 'Sam', items: 0 }, p)).toBe(true)
    expect(guideRowDone('profile', { firstName: '  ', items: 0 }, p)).toBe(false)
    expect(guideRowDone('profile', NOTHING, p)).toBe(false)
    expect(guideRowDone('first-submission', { firstName: null, items: 1 }, p)).toBe(true)
    expect(guideRowDone('first-submission', NOTHING, p)).toBe(false)
  })

  it('takes the other rows from this device only', () => {
    expect(guideRowDone('organization-page', EVERYTHING, emptyGuideProgress())).toBe(false)
    expect(guideRowDone('organization-page', NOTHING, withOpened('organization-page'))).toBe(true)
    // Data never stands in for "opened once", and storage never stands in for data.
    expect(guideRowDone('profile', NOTHING, { closed: false, opened: ['profile'] as GettingStartedId[] })).toBe(false)
  })

  it('gives every reader their own rows, each with its done-ness', () => {
    for (const who of Object.values(READERS)) {
      const rows = welcomeRows(who, { firstName: 'Sam', items: 0 }, withOpened('review-queue', 'organization-page'))
      expect(rows.map((r) => r.id)).toEqual(gettingStarted(who).map((r) => r.id))
      for (const r of rows) {
        const expected = r.id === 'profile' || r.id === 'review-queue' || r.id === 'organization-page'
        expect(r.done, `${r.id}`).toBe(expected)
      }
    }
  })

  it('links a row to its guide only when this reader may read it (stubs and higher roles: no link)', () => {
    for (const who of Object.values(READERS)) {
      for (const r of welcomeRows(who, NOTHING, emptyGuideProgress())) {
        const g = guide(r.guide)
        expect(r.guideTitle).toBe(g && canRead(g, who) ? g.title : null)
      }
    }
  })
})

describe('when the card retires', () => {
  it('stays for a newcomer, retires when closed', () => {
    for (const who of Object.values(READERS)) {
      const rows = welcomeRows(who, NOTHING, emptyGuideProgress())
      expect(welcomeRetired(rows, emptyGuideProgress())).toBe(false)
      expect(welcomeRetired(rows, closeGuideProgress(emptyGuideProgress()))).toBe(true)
    }
  })

  it('retires a member once the name and a submission are in', () => {
    const p = emptyGuideProgress()
    expect(welcomeRetired(welcomeRows(MEMBER, { firstName: 'Sam', items: 0 }, p), p)).toBe(false)
    expect(welcomeRetired(welcomeRows(MEMBER, EVERYTHING, p), p)).toBe(true)
  })

  it('needs an editor to open their organization’s page too', () => {
    const before = emptyGuideProgress()
    expect(welcomeRetired(welcomeRows(EDITOR, EVERYTHING, before), before)).toBe(false)
    const after = withOpened('organization-page')
    expect(welcomeRetired(welcomeRows(EDITOR, EVERYTHING, after), after)).toBe(true)
  })

  it('never waits on the optional calendar row', () => {
    const p = withOpened('organization-page')
    const rows = welcomeRows(OWNER, EVERYTHING, p)
    expect(rows.find((r) => r.id === 'connect-calendar')).toMatchObject({ optional: true, done: false })
    expect(welcomeRetired(rows, p)).toBe(true)
  })

  it('needs staff to open the queue and read how review works', () => {
    const half = withOpened('review-queue')
    expect(welcomeRetired(welcomeRows(STAFF, EVERYTHING, half), half)).toBe(false)
    const all = markGuideRowOpened(half, 'read-review')
    expect(welcomeRetired(welcomeRows(STAFF, EVERYTHING, all), all)).toBe(true)
  })
})

describe('storage', () => {
  it('loads, saves and clears one person’s progress', () => {
    const s = memoryStorage()
    expect(loadGuideProgress(s, 'u1')).toEqual(emptyGuideProgress())
    expect(saveGuideProgress(s, 'u1', closeGuideProgress(emptyGuideProgress()))).toBe(true)
    expect(loadGuideProgress(s, 'u1').closed).toBe(true)
    expect(loadGuideProgress(s, 'u2').closed).toBe(false)
    clearGuideProgress(s, 'u1')
    expect(loadGuideProgress(s, 'u1')).toEqual(emptyGuideProgress())
  })

  it('records a visit without losing what another tab wrote', () => {
    const s = memoryStorage({ [guideProgressKey('u1')]: '{"closed":false,"opened":["review-queue"]}' })
    const p = recordGuideRowOpened(s, 'u1', 'read-review')
    expect(p.opened).toEqual(['review-queue', 'read-review'])
    expect(parseGuideProgress(s.data.get(guideProgressKey('u1')))).toEqual(p)
  })

  it('never throws when storage is missing or blocked', () => {
    for (const s of [null, throwing]) {
      expect(loadGuideProgress(s, 'u1')).toEqual(emptyGuideProgress())
      expect(saveGuideProgress(s, 'u1', emptyGuideProgress())).toBe(false)
      expect(() => clearGuideProgress(s, 'u1')).not.toThrow()
      expect(recordGuideRowOpened(s, 'u1', 'review-queue').opened).toEqual(['review-queue'])
    }
  })
})
