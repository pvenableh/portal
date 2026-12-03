import { beforeAll, describe, expect, it } from 'vitest'
import type { ActivityLookups, LinkRow, ReviewRow } from '../../server/utils/manageActivity'

// The pure half of /manage/activity: which sources a filter reads, the Directus filters, and how review-trail rows and
// partner links become feed entries. Nitro auto-imports aren't used at module level, so the file imports as it is.
let act: typeof import('../../server/utils/manageActivity')
beforeAll(async () => {
  act = await import('../../server/utils/manageActivity')
})

const ANA = '11111111-1111-4111-8111-111111111111'
const BEN = '22222222-2222-4222-8222-222222222222'

const look: ActivityLookups = {
  users: new Map([
    [ANA, { id: ANA, name: 'Ana Staff', email: 'ana@example.com' }],
    [BEN, { id: BEN, name: 'Ben Partner', email: null }],
  ]),
  titles: new Map([['events:12', 'Open House']]),
  partners: new Map([[5, { name: 'Broome Chamber', slug: 'broome-chamber', published: true }]]),
}

const review = (over: Partial<ReviewRow>): ReviewRow => ({
  id: 'r1',
  target_collection: 'events',
  target_item: '12',
  action: 'approved',
  note: null,
  by: ANA,
  date_created: '2026-12-02T15:00:00.000Z',
  ...over,
})
const link = (over: Partial<LinkRow>): LinkRow => ({
  id: 'l1',
  user: BEN,
  partner: 5,
  role: 'editor',
  status: 'active',
  invited_by: ANA,
  date_created: '2026-12-01T10:00:00.000Z',
  date_updated: null,
  ...over,
})

describe('activity', () => {
  it('reads only the sources a filter needs', () => {
    expect(act.sourcesFor({})).toEqual({ reviews: true, links: true })
    expect(act.sourcesFor({ action: 'linked' })).toEqual({ reviews: false, links: true })
    expect(act.sourcesFor({ action: 'approved' })).toEqual({ reviews: true, links: false })
    expect(act.sourcesFor({ kind: 'event' })).toEqual({ reviews: true, links: false })
    // Partners: admin status changes are in the review trail, submissions and returns never are.
    expect(act.sourcesFor({ kind: 'partner', action: 'approved' })).toEqual({ reviews: true, links: false })
    expect(act.sourcesFor({ kind: 'partner', action: 'returned' })).toEqual({ reviews: false, links: false })
  })

  it('keeps profile edits apart from content reviews', () => {
    expect(JSON.stringify(act.reviewFilter({ action: 'profile_edited' }))).toContain(
      '"target_collection":{"_eq":"partners"}',
    )
    expect(JSON.stringify(act.reviewFilter({ action: 'profile_edited' }))).toContain('"action":{"_eq":"submitted"}')
    expect(JSON.stringify(act.reviewFilter({ action: 'submitted' }))).toContain('"_neq":"partners"')
    // Approved / unpublished / archived include partners (an admin's status change).
    expect(JSON.stringify(act.reviewFilter({ action: 'archived' }))).not.toContain('partners')
    expect(act.reviewFilter({})).toEqual({})
  })

  it('names who did what to which item, newest first', () => {
    const out = act.buildActivity(
      [
        review({}),
        review({
          id: 'r2',
          target_collection: 'partners',
          target_item: '5',
          action: 'submitted',
          by: BEN,
          note: 'Profile edited (live): phone',
          date_created: '2026-12-03T09:00:00.000Z',
        }),
        review({
          id: 'r3',
          target_item: '99',
          action: 'returned',
          note: 'Add a date',
          date_created: '2026-11-30T09:00:00.000Z',
        }),
      ],
      [link({})],
      look,
    )
    expect(out.map((e) => e.action)).toEqual(['profile_edited', 'approved', 'linked', 'returned'])
    expect(out[0]).toMatchObject({
      by: { name: 'Ben Partner' },
      target: { title: 'Broome Chamber', href: '/partners/broome-chamber' },
    })
    expect(out[1]).toMatchObject({ target: { kind: 'event', title: 'Open House', href: '/manage/review/event/12' } })
    expect(out[2]).toMatchObject({ by: { name: 'Ana Staff' }, subject: { name: 'Ben Partner' }, note: 'As editor.' })
    // An item that no longer exists keeps its entry, without a link.
    expect(out[3]).toMatchObject({ target: { title: 'Removed item', href: null }, note: 'Add a date' })
  })

  it('shows an admin publishing an organization as that action, not a profile edit', () => {
    const [e] = act.buildActivity(
      [
        review({
          target_collection: 'partners',
          target_item: '5',
          action: 'approved',
          note: 'Status: draft → published',
        }),
      ],
      [],
      look,
    )
    expect(e).toMatchObject({ action: 'approved', target: { kind: 'partner', title: 'Broome Chamber' } })
    expect(act.reviewAction('partners', 'submitted')).toBe('profile_edited')
    expect(act.reviewAction('partners', 'archived')).toBe('archived')
  })

  it('shows removals without a "by" (partner_members does not record it) and pending invites as such', () => {
    const [removed, pending] = act.buildActivity(
      [],
      [
        link({ id: 'l2', status: 'removed', date_updated: '2026-12-03T00:00:00.000Z' }),
        link({ id: 'l3', status: 'pending' }),
      ],
      look,
    )
    expect(removed).toMatchObject({ action: 'unlinked', by: null, at: '2026-12-03T00:00:00.000Z' })
    expect(pending!.note).toMatch(/not accepted yet/)
  })

  it('pages by time and hands back a cursor only when there is more', () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      review({ id: `r${i}`, date_created: new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString() }),
    )
    const all = act.buildActivity(many, [], look)
    const first = act.pageOf(all, undefined, false)
    expect(first.entries).toHaveLength(act.PAGE_SIZE)
    expect(first.next).toBe(first.entries.at(-1)!.at)
    const second = act.pageOf(all, first.next!, false)
    expect(second.entries).toHaveLength(10)
    expect(second.next).toBeNull()
  })
})
