import { beforeAll, describe, expect, it } from 'vitest'

// Server helpers that need no Directus: rich-text cleaning, upload tickets, join links, the partner profile diff.
// Nitro's auto-imports (useRuntimeConfig, createError, isUuid) are stubbed with what these helpers read.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const g = globalThis as Record<string, unknown>
g.useRuntimeConfig = () => ({ session: { password: 'test-session-password-of-32-chars!!' }, manage: { folders: {} } })
g.createError = (o: { statusCode: number; message: string }) => Object.assign(new Error(o.message), o)
g.isUuid = (v: unknown) => typeof v === 'string' && UUID.test(v)

let html: typeof import('../../server/utils/manageHtml')
let media: typeof import('../../server/utils/manageMedia')
let people: typeof import('../../server/utils/managePeople')
let partners: typeof import('../../server/utils/managePartners')
beforeAll(async () => {
  html = await import('../../server/utils/manageHtml')
  media = await import('../../server/utils/manageMedia')
  people = await import('../../server/utils/managePeople')
  partners = await import('../../server/utils/managePartners')
})

const ME = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const FILE = '33333333-3333-4333-8333-333333333333'

describe('rich text', () => {
  it('turns plain text into paragraphs and escapes it', () => {
    expect(html.cleanRichText('One <b\n\nTwo\nlines')).toBe('<p>One &lt;b</p><p>Two<br />lines</p>')
    expect(html.cleanRichText('   ')).toBeNull()
    expect(html.cleanRichText(null)).toBeNull()
  })

  it('keeps the allowlist and drops scripts, handlers, styles and bad links', () => {
    const out = html.cleanRichText(
      '<p onclick="x()" style="color:red">Hi <strong>there</strong><script>alert(1)</script> <a href="javascript:alert(1)">bad</a> <a href="https://so-tier.com">good</a></p><img src=x onerror=alert(1)><iframe src="https://e.example"></iframe>',
    )!
    expect(out).not.toMatch(/script|onclick|style=|onerror|<img|<iframe|javascript:/i)
    expect(out).toContain('<strong>there</strong>')
    expect(out).toContain('<a href="https://so-tier.com" target="_blank" rel="noopener nofollow">good</a>')
  })

  it('shows simple stored HTML back as text', () => {
    expect(html.richTextForForm('<p>One</p><p>Two<br>three &amp; four</p>')).toBe('One\n\nTwo\nthree & four')
    expect(html.richTextForForm('<p>Keep <strong>this</strong></p>')).toBe('<p>Keep <strong>this</strong></p>')
  })
})

describe('upload tickets', () => {
  it('vouch for one person, one kind, until they expire', () => {
    const t = media.mediaTicket(FILE, ME, 'image')
    expect(media.readMediaTicket(t, ME, 'image')).toBe(FILE)
    expect(media.readMediaTicket(t, OTHER, 'image')).toBeNull()
    expect(media.readMediaTicket(t, ME, 'audio')).toBeNull()
    expect(
      media.readMediaTicket(
        t.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')),
        ME,
        'image',
      ),
    ).toBeNull()
    const [id, kind, , sig] = t.split('.')
    expect(media.readMediaTicket(`${id}.${kind}.${Date.now() - 1}.${sig}`, ME, 'image')).toBeNull()
  })

  it('let a form keep the current file, attach an uploaded one, or clear it, and nothing else', () => {
    const t = media.mediaTicket(FILE, ME, 'image')
    expect(media.resolveFileField(undefined, FILE, ME, 'image')).toBeUndefined()
    expect(media.resolveFileField(null, FILE, ME, 'image')).toBeNull()
    expect(media.resolveFileField(FILE, FILE, ME, 'image')).toBe(FILE)
    expect(media.resolveFileField(t, null, ME, 'image')).toBe(FILE)
    // Someone else's file id, sent bare, is refused.
    expect(() => media.resolveFileField(OTHER, FILE, ME, 'image')).toThrow()
    expect(() => media.resolveFileField(t, null, OTHER, 'image')).toThrow()
  })

  it('recognise MP3s by their bytes', () => {
    expect(media.sniffMp3(new Uint8Array([0x49, 0x44, 0x33, 4]))).toBe(true)
    expect(media.sniffMp3(new Uint8Array([0xff, 0xfb, 0x90]))).toBe(true)
    expect(media.sniffMp3(new Uint8Array([0x3c, 0x68, 0x74]))).toBe(false)
  })
})

describe('partner join links', () => {
  it('round-trip, and refuse tampering and expiry', () => {
    const now = Date.now()
    const t = people.joinToken({ e: 'pat@example.com', p: 7, r: 'editor', b: ME }, now)
    expect(people.readJoinToken(t, now)).toMatchObject({ e: 'pat@example.com', p: 7, r: 'editor', b: ME })
    expect(people.readJoinToken(t, now + 15 * 24 * 3600_000)).toBeNull()
    const [payload, sig] = t.split('.')
    const forged = Buffer.from(
      JSON.stringify({ e: 'pat@example.com', p: 8, r: 'owner', b: ME, x: now + 1e9 }),
    ).toString('base64url')
    expect(people.readJoinToken(`${forged}.${sig}`, now)).toBeNull()
    expect(people.readJoinToken(`${payload}.${sig}.x`, now)).toBeNull()
    expect(people.readJoinToken(42, now)).toBeNull()
  })
})

describe('partner profile', () => {
  it('sends only the profile fields that changed', () => {
    const current = { partner: 'Chamber', phone: '1', email: null, status: 'published', search_phrases: ['a'] }
    expect(partners.profilePatch(current, { partner: 'Chamber', phone: '2', search_phrases: ['a'] })).toEqual({
      phone: '2',
    })
    expect(partners.profilePatch(current, { status: 'archived' } as Record<string, unknown>)).toEqual({})
    // A no-change save sends nothing at all.
    expect(partners.profilePatch(current, { partner: 'Chamber', phone: '1', email: null })).toEqual({})
  })

  it('works out the service links to add and remove', () => {
    const rows = [
      { id: 1, partner_categories_id: 'a', sort: 1 },
      { id: 2, partner_categories_id: 'b', sort: 2 },
    ]
    expect(partners.servicesDiff(rows, ['a', 'b'])).toEqual({ add: [], remove: [] })
    expect(partners.servicesDiff(rows, ['b', 'c'])).toEqual({ add: [{ category: 'c', sort: 2 }], remove: [1] })
    expect(partners.servicesDiff(rows, [])).toEqual({ add: [], remove: [1, 2] })
  })

  it('takes only the three partner statuses, and logs each as a review action Activity understands', async () => {
    const { partnerStatusInput } = await import('../../shared/utils/manage')
    expect(partnerStatusInput.safeParse({ status: 'published' }).success).toBe(true)
    for (const status of ['in_review', 'deleted', '', undefined])
      expect(partnerStatusInput.safeParse({ status }).success).toBe(false)
    expect(partners.STATUS_LOG_ACTION).toEqual({ published: 'approved', draft: 'unpublished', archived: 'archived' })
  })
})
