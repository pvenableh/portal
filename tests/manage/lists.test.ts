import { describe, expect, it } from 'vitest'
import {
  filterQueue,
  inboxBlocks,
  isReturned,
  kindChips,
  nextInQueue,
  orgChips,
  queueQuery,
  statusChips,
} from '../../app/utils/manageLists'
import type { ManageListItem, ReviewQueueItem } from '../../shared/types/manage'

// The Manage lists' pure helpers: inbox blocks, filter chips, and which item opens after a review decision.
const q = (kind: ReviewQueueItem['kind'], id: number, partner: number | null = null): ReviewQueueItem => ({
  kind,
  id,
  title: `${kind} ${id}`,
  status: 'in_review',
  updatedAt: null,
  submitter: null,
  partner: partner ? { id: partner, name: partner === 1 ? 'Broome Chamber' : 'Tioga Arts' } : null,
})
const mine = (over: Partial<ManageListItem>): ManageListItem => ({
  kind: 'event',
  id: 1,
  title: 'x',
  status: 'draft',
  updatedAt: null,
  date: null,
  partner: null,
  mine: true,
  returnNote: null,
  ...over,
})

describe('inbox', () => {
  it('splits a person’s items into returned, in review, drafts and the rest', () => {
    const b = inboxBlocks([
      mine({ id: 1, returnNote: 'Add a time' }),
      mine({ id: 2 }),
      mine({ id: 3, status: 'in_review' }),
      mine({ id: 4, status: 'published' }),
      mine({ id: 5, status: 'deleted' }),
    ])
    expect([b.returned, b.inReview, b.drafts, b.done].map((l) => l.map((i) => i.id))).toEqual([[1], [3], [2], [4, 5]])
  })
})

describe('a returned item', () => {
  it('is a draft whose newest review entry is a return', () => {
    expect(isReturned({ status: 'draft', history: [{ action: 'returned' }, { action: 'submitted' }] })).toBe(true)
    expect(isReturned({ status: 'draft', history: [{ action: 'submitted' }, { action: 'returned' }] })).toBe(false)
    expect(isReturned({ status: 'in_review', history: [{ action: 'returned' }] })).toBe(false)
    expect(isReturned({ status: 'draft', history: [] })).toBe(false)
  })
})

describe('chips', () => {
  const queue = [q('event', 1, 1), q('event', 2, 2), q('story', 3, 1), q('business', 4)]
  it('count kinds, organizations and statuses present', () => {
    expect(kindChips(queue).map((c) => [c.value, c.count])).toEqual([
      ['event', 2],
      ['business', 1],
      ['story', 1],
    ])
    expect(orgChips(queue).map((c) => [c.value, c.label, c.count])).toEqual([
      ['1', 'Broome Chamber', 2],
      ['2', 'Tioga Arts', 1],
      ['none', 'No organization', 1],
    ])
    expect(statusChips([{ status: 'archived' }, { status: 'deleted' }, { status: 'draft' }])).toEqual([
      { value: 'draft', label: 'Draft', count: 1 },
      { value: 'withdrawn', label: 'Withdrawn', count: 2 },
    ])
  })
  it('filter the queue and keep the filter in the address', () => {
    expect(filterQueue(queue, { kind: 'event', org: '1' }).map((i) => i.id)).toEqual([1])
    expect(filterQueue(queue, { org: 'none' }).map((i) => i.id)).toEqual([4])
    expect(queueQuery({ kind: 'event', org: '' })).toEqual({ kind: 'event' })
  })
})

describe('next in queue', () => {
  const before = [q('event', 1), q('event', 2), q('event', 3)]
  it('opens the item after the decided one', () => {
    expect(nextInQueue(before, [before[0]!, before[2]!], before[1]!)?.id).toBe(3)
  })
  it('wraps to the first one still waiting when it was the last', () => {
    expect(nextInQueue(before, [before[0]!, before[1]!], before[2]!)?.id).toBe(1)
  })
  it('skips items someone else decided meanwhile, and ends at the queue', () => {
    expect(nextInQueue(before, [before[2]!], before[0]!)?.id).toBe(3)
    expect(nextInQueue(before, [], before[0]!)).toBeNull()
    // The decision didn't take (still in the list): never reopen the same item.
    expect(nextInQueue([before[0]!], [before[0]!], before[0]!)).toBeNull()
  })
})
