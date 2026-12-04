import { describe, expect, it } from 'vitest'
import {
  type Actor,
  KIND_INPUT,
  canCreate,
  canEditRow,
  canSubmitterMove,
  canUsePartner,
  changedKeys,
  firstIssue,
  isPodcastEmbedUrl,
  linkInput,
  partnerProfileInput,
  partnerScope,
  retiredStatus,
  reviewInput,
  reviewTarget,
  submitterStatuses,
  withdrawnListFilter,
} from '../../shared/utils/manage'

// The /manage rules (shared/utils/manage.ts): who may edit what, which status moves are allowed, and the validators.
// The server routes apply exactly these before any write as the Portal Server account.

const ME = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const member: Actor = { id: ME, role: 'member', partners: [] }
const contributor: Actor = { id: ME, role: 'contributor', partners: [7] }
const moderator: Actor = { id: ME, role: 'moderator', partners: [] }

describe('ownership', () => {
  it('lets anyone edit their own submission', () => {
    expect(canEditRow(member, { submitted_by: ME })).toBe(true)
    expect(canEditRow(member, { submitted_by: OTHER })).toBe(false)
    expect(canEditRow(member, { submitted_by: null })).toBe(false)
  })

  it('lets a contributor edit their partner’s rows, whoever submitted them', () => {
    expect(canEditRow(contributor, { submitted_by: OTHER, partner: 7 })).toBe(true)
    expect(canEditRow(contributor, { submitted_by: null, partner: 7 })).toBe(true)
    expect(canEditRow(contributor, { submitted_by: OTHER, partner: 8 })).toBe(false)
    // Opportunities link partners through a junction.
    expect(canEditRow(contributor, { submitted_by: OTHER, partners: [3, 7] })).toBe(true)
    expect(canEditRow(contributor, { submitted_by: OTHER, partners: [3] })).toBe(false)
  })

  it('ignores a partner link without a contributor or staff membership', () => {
    const stray: Actor = { id: ME, role: 'member', partners: [7] }
    expect(partnerScope(stray)).toEqual([])
    expect(canEditRow(stray, { submitted_by: OTHER, partner: 7 })).toBe(false)
    expect(canUsePartner({ ...stray, role: null }, 7)).toBe(false)
  })

  it('does not let moderators edit others’ submissions through /manage (they review instead)', () => {
    expect(canEditRow(moderator, { submitted_by: OTHER, partner: 7 })).toBe(false)
    expect(canEditRow({ ...moderator, partners: [7] }, { submitted_by: OTHER, partner: 7 })).toBe(true)
  })

  it('decides what can be created, on one’s own or for a partner', () => {
    expect(canCreate(member, 'event', null)).toBe(true)
    expect(canCreate(member, 'business', null)).toBe(true)
    expect(canCreate(member, 'podcast', null)).toBe(true)
    expect(canCreate(member, 'promotion', null)).toBe(true)
    expect(canCreate(member, 'story', null)).toBe(false)
    expect(canCreate(member, 'opportunity', null)).toBe(false)
    expect(canCreate(member, 'event', 7)).toBe(false)
    expect(canCreate(contributor, 'story', 7)).toBe(true)
    expect(canCreate(contributor, 'opportunity', 7)).toBe(true)
    expect(canCreate(contributor, 'story', 8)).toBe(false)
    // Business listings are personal; they never belong to a partner.
    expect(canCreate(contributor, 'business', 7)).toBe(false)
  })
})

describe('status moves', () => {
  it('never lets a submitter publish', () => {
    for (const from of [null, 'draft', 'in_review', 'published', 'archived'] as const) {
      expect(canSubmitterMove('event', from, 'published')).toBe(false)
      expect(canSubmitterMove('story', from, 'published')).toBe(false)
    }
  })

  it('starts as a draft or in review', () => {
    expect(canSubmitterMove('event', null, 'draft')).toBe(true)
    expect(canSubmitterMove('event', null, 'in_review')).toBe(true)
    expect(canSubmitterMove('event', null, 'deleted')).toBe(false)
  })

  it('takes a live item back to review or draft on edit, or withdraws it', () => {
    expect(canSubmitterMove('story', 'published', 'in_review')).toBe(true)
    expect(canSubmitterMove('story', 'published', 'draft')).toBe(true)
    expect(canSubmitterMove('story', 'published', 'archived')).toBe(true)
  })

  it('uses deleted for events and archived for everything else', () => {
    expect(retiredStatus('event')).toBe('deleted')
    expect(retiredStatus('podcast')).toBe('archived')
    expect(submitterStatuses('event')).toEqual(['draft', 'in_review', 'deleted'])
    expect(canSubmitterMove('event', 'draft', 'archived')).toBe(false)
    expect(canSubmitterMove('news' as never, 'draft', 'deleted')).toBe(false)
  })

  it('lists only items withdrawn in /manage: submitted by a person, and never an imported event', () => {
    expect(withdrawnListFilter('podcast')).toEqual({
      _and: [{ status: { _eq: 'archived' } }, { submitted_by: { _nnull: true } }],
    })
    expect(withdrawnListFilter('event')).toEqual({
      _and: [
        { status: { _eq: 'deleted' } },
        { submitted_by: { _nnull: true } },
        { source_integration: { _null: true } },
      ],
    })
  })

  it('reopens a withdrawn item only as a draft', () => {
    expect(canSubmitterMove('event', 'deleted', 'draft')).toBe(true)
    expect(canSubmitterMove('event', 'deleted', 'in_review')).toBe(false)
    expect(canSubmitterMove('promotion', 'archived', 'in_review')).toBe(false)
  })

  it('maps moderator actions to statuses, only from the right state', () => {
    expect(reviewTarget('approve', 'in_review')).toBe('published')
    expect(reviewTarget('return', 'in_review')).toBe('draft')
    expect(reviewTarget('unpublish', 'published')).toBe('draft')
    expect(reviewTarget('approve', 'draft')).toBeNull()
    expect(reviewTarget('approve', 'published')).toBeNull()
    expect(reviewTarget('return', 'published')).toBeNull()
    expect(reviewTarget('unpublish', 'in_review')).toBeNull()
  })
})

describe('validators', () => {
  it('accepts a minimal event and cleans empty strings to null', () => {
    const r = KIND_INPUT.event.safeParse({ title: '  [TEST] Open house ', date: '2027-03-14', time: '', link: '', status: 'draft' })
    expect(r.success).toBe(true)
    expect(r.data).toMatchObject({ title: '[TEST] Open house', date: '2027-03-14', time: null, link: null, status: 'draft' })
  })

  it('rejects a bad date, a bad link and a javascript: URL', () => {
    expect(KIND_INPUT.event.safeParse({ title: 'x', date: '2027-02-30x' }).success).toBe(false)
    expect(KIND_INPUT.event.safeParse({ title: 'x', date: '2027-03-14', link: 'example.com' }).success).toBe(false)
    expect(KIND_INPUT.event.safeParse({ title: 'x', date: '2027-03-14', registration_url: 'javascript:alert(1)' }).success).toBe(false)
  })

  it('refuses a published status from the form', () => {
    expect(KIND_INPUT.event.safeParse({ title: 'x', date: '2027-03-14', status: 'published' }).success).toBe(false)
  })

  it('needs a title, and reports the field', () => {
    const r = KIND_INPUT.event.safeParse({ title: '   ', date: '2027-03-14' })
    expect(r.success).toBe(false)
    expect(firstIssue(r.error!)).toEqual({ field: 'title', message: 'Add a title.' })
  })

  it('needs audio or an embed before a podcast goes to review, and only YouTube or Spotify embeds', () => {
    expect(KIND_INPUT.podcast.safeParse({ title: 'Ep 1', status: 'draft' }).success).toBe(true)
    const r = KIND_INPUT.podcast.safeParse({ title: 'Ep 1', status: 'in_review' })
    expect(r.success).toBe(false)
    expect(firstIssue(r.error!).field).toBe('embed_url')
    expect(KIND_INPUT.podcast.safeParse({ title: 'Ep 1', status: 'in_review', embed_url: 'https://open.spotify.com/episode/abc' }).success).toBe(true)
    expect(isPodcastEmbedUrl('https://youtu.be/abc')).toBe(true)
    expect(isPodcastEmbedUrl('https://evil.example/youtube.com')).toBe(false)
    expect(isPodcastEmbedUrl('http://www.youtube.com/watch?v=1')).toBe(true)
  })

  it('checks featured spot dates and story links', () => {
    expect(KIND_INPUT.promotion.safeParse({ title: 'x', starts_on: '2027-05-02', ends_on: '2027-05-01' }).success).toBe(false)
    expect(KIND_INPUT.promotion.safeParse({ title: 'x', starts_on: '2027-05-01', ends_on: '2027-05-01' }).success).toBe(true)
    expect(KIND_INPUT.story.safeParse({ title: 'x', external_article: true }).success).toBe(false)
    expect(KIND_INPUT.story.safeParse({ title: 'x', external_article: true, link: 'https://news.example/a' }).success).toBe(true)
  })

  it('takes a featured spot’s text only as long as Discover shows it', () => {
    const ok = { title: 'x'.repeat(120), blurb: 'x'.repeat(280), link_label: 'x'.repeat(40) }
    expect(KIND_INPUT.promotion.safeParse(ok).success).toBe(true)
    expect(KIND_INPUT.promotion.safeParse({ ...ok, title: 'x'.repeat(121) }).success).toBe(false)
    expect(KIND_INPUT.promotion.safeParse({ ...ok, blurb: 'x'.repeat(281) }).success).toBe(false)
    expect(KIND_INPUT.promotion.safeParse({ ...ok, link_label: 'x'.repeat(41) }).success).toBe(false)
  })

  it('limits partner profile input and services', () => {
    expect(partnerProfileInput.safeParse({ email: 'not-an-email' }).success).toBe(false)
    expect(partnerProfileInput.safeParse({ services: ['not-a-uuid'] }).success).toBe(false)
    const many = Array.from({ length: 9 }, (_, i) => `0000000${i}-0000-4000-8000-000000000000`)
    expect(partnerProfileInput.safeParse({ services: many }).success).toBe(false)
    // Fields the partner may not change are simply not part of the shape.
    const r = partnerProfileInput.safeParse({ phone: '607-555-0100', status: 'archived', slug: 'x' })
    expect(r.success && r.data).toEqual({ phone: '607-555-0100' })
  })

  it('needs a note to return an item', () => {
    expect(reviewInput.safeParse({ action: 'return' }).success).toBe(false)
    expect(reviewInput.safeParse({ action: 'return', note: 'Add the venue.' }).success).toBe(true)
    expect(reviewInput.safeParse({ action: 'approve' }).success).toBe(true)
    expect(reviewInput.safeParse({ action: 'publish' }).success).toBe(false)
  })

  it('normalises the email when linking a person', () => {
    const r = linkInput.safeParse({ email: '  Pat@Example.COM ', partner: 4 })
    expect(r.success && r.data).toEqual({ email: 'pat@example.com', partner: 4, role: 'editor' })
  })

  it('lists only changed keys', () => {
    expect(changedKeys({ a: 1, b: 'x', c: null }, { a: 1, b: 'y', c: undefined })).toEqual(['b'])
    expect(changedKeys({ list: ['a'] }, { list: ['a'] })).toEqual([])
    expect(changedKeys({ v: null }, { v: '' as unknown as null })).toEqual(['v'])
  })
})
