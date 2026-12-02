import { describe, expect, it } from 'vitest'
import { formatClock, formatLength, parseDuration, parseEmbedUrl, slugify } from '../../shared/podcast'
import {
  compareEpisodes,
  mergeEpisodes,
  normalisePortalEpisode,
  normaliseSt8Episode,
} from '../../server/utils/podcastNormalise'

const o = {
  cleanHtml: (h: string | null | undefined) => (h ? h.replace(/<script[\s\S]*?<\/script>/g, '') : null),
  audioUrl: (id: string) => `/audio/${id}`,
  imageUrl: (id: string) => `/img/${id}`,
  withTranscript: true,
}

describe('parseEmbedUrl', () => {
  it('reads YouTube in its common forms', () => {
    for (const u of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ',
      'https://m.youtube.com/embed/dQw4w9WgXcQ',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    ]) {
      expect(parseEmbedUrl(u)).toEqual({
        kind: 'youtube',
        src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0',
        height: null,
      })
    }
  })
  it('reads Spotify episodes (short player) and shows (tall)', () => {
    expect(parseEmbedUrl('https://open.spotify.com/episode/abc123XYZ?si=1')?.height).toBe(152)
    expect(parseEmbedUrl('https://open.spotify.com/intl-fr/episode/abc123XYZ')?.src).toContain(
      '/embed/episode/abc123XYZ',
    )
    expect(parseEmbedUrl('https://open.spotify.com/show/abc123XYZ')?.height).toBe(352)
  })
  it('reads Vimeo with its hash', () => {
    expect(parseEmbedUrl('https://vimeo.com/123456/abcdef')?.src).toContain('video/123456?autoplay=1&dnt=1&h=abcdef')
  })
  it('refuses everything else', () => {
    for (const u of [
      '',
      null,
      undefined,
      'not a url',
      'javascript:alert(1)',
      'https://evil.example/watch?v=dQw4w9WgXcQ',
      'https://www.youtube.com/watch',
      'https://open.spotify.com/user/x',
    ]) {
      expect(parseEmbedUrl(u as string)).toBeNull()
    }
  })
})

describe('durations and slugs', () => {
  it('parses clocks, minutes and numbers', () => {
    expect(parseDuration('42:10')).toBe(2530)
    expect(parseDuration('1:02:03')).toBe(3723)
    expect(parseDuration('42')).toBe(2520)
    expect(parseDuration(1800)).toBe(1800)
    for (const bad of [null, '', 'abc', '1:xx', '0:00', -5]) expect(parseDuration(bad as never)).toBeNull()
  })
  it('formats them', () => {
    expect(formatClock(3723)).toBe('1:02:03')
    expect(formatClock(754)).toBe('12:34')
    expect(formatLength(2530)).toBe('42 min')
    expect(formatLength(3900)).toBe('1 hr 5 min')
  })
  it('slugifies', () => {
    expect(slugify('Café & Homes: Part 2!')).toBe('cafe-and-homes-part-2')
    expect(slugify('')).toBe('')
  })
})

describe('normalisePortalEpisode', () => {
  const row = {
    id: 'e1',
    status: 'published',
    slug: 'Hello World',
    title: ' Hello ',
    summary: 'S',
    audio: 'file-1',
    embed_url: null,
    duration_seconds: 600,
    published_on: '2026-03-09',
    image: 'img-1',
    transcript: '<p>Hi</p><script>x</script>',
    show: { status: 'published', title: 'My Show', slug: 'my-show' },
    partner: { id: 4, status: 'published', partner: 'Acme', slug: 'acme' },
  }
  it('maps a published audio episode', () => {
    const e = normalisePortalEpisode(row, o)!
    expect(e).toMatchObject({
      id: 'portal:e1',
      slug: 'hello-world',
      title: 'Hello',
      audioUrl: '/audio/file-1',
      embed: null,
      durationSeconds: 600,
      publishedOn: '2026-03-09',
      show: { slug: 'my-show', title: 'My Show' },
      partner: { id: 4, name: 'Acme', slug: 'acme' },
      imageUrl: '/img/img-1',
      hasTranscript: true,
    })
    expect(e.transcript).toBe('<p>Hi</p>')
  })
  it('uses an embed only when there is no file, and drops unplayable or unpublished rows', () => {
    const embed = normalisePortalEpisode({ ...row, audio: null, embed_url: 'https://youtu.be/dQw4w9WgXcQ' }, o)!
    expect(embed.embed?.kind).toBe('youtube')
    expect(embed.audioUrl).toBeNull()
    expect(normalisePortalEpisode({ ...row, audio: null, embed_url: 'https://example.com/x' }, o)).toBeNull()
    expect(normalisePortalEpisode({ ...row, status: 'in_review' }, o)).toBeNull()
    expect(normalisePortalEpisode({ ...row, title: '  ' }, o)).toBeNull()
  })
  it('hides an unpublished show or partner', () => {
    const e = normalisePortalEpisode(
      { ...row, show: { ...row.show, status: 'draft' }, partner: { ...row.partner, status: 'draft' } },
      o,
    )!
    expect(e.show).toBeNull()
    expect(e.partner).toBeNull()
  })
  it('only says there is a transcript when it has text', () => {
    expect(normalisePortalEpisode({ ...row, transcript: '<p>&nbsp;</p>' }, o)!.hasTranscript).toBe(false)
  })
  it('leaves the transcript body out when not asked for it', () => {
    expect('transcript' in normalisePortalEpisode(row, { ...o, withTranscript: false })!).toBe(false)
  })
})

describe('normaliseSt8Episode', () => {
  const row = {
    id: 7,
    title: 'Episode seven',
    url: 'episode-seven',
    episode_number: 7,
    date_published: '2026-01-05T00:00:00',
    summary: 'x',
    duration: '42:10',
    audio_file: { id: 'a1', type: 'audio/mpeg' },
    cover_image: { id: 'c1' },
    guests: [{ people_id: { name: 'Pat' } }, { people_id: null }],
  }
  it('maps the ST8 shape', () => {
    expect(normaliseSt8Episode(row, o)).toMatchObject({
      id: 'st8:7',
      slug: 'episode-seven',
      episodeNumber: 7,
      publishedOn: '2026-01-05',
      durationSeconds: 2530,
      guests: ['Pat'],
      audioUrl: '/audio/a1',
      imageUrl: '/img/c1',
      show: { slug: 'rebuilding-so-tier' },
      partner: null,
    })
  })
  it('falls back to a slug from the title, and drops episodes with nothing to play', () => {
    expect(normaliseSt8Episode({ ...row, url: null }, o)!.slug).toBe('episode-seven')
    expect(normaliseSt8Episode({ ...row, audio_file: null, embed_url: null }, o)).toBeNull()
  })
})

describe('mergeEpisodes', () => {
  const ep = (id: string, slug: string, publishedOn: string | null, show = 'rebuilding-so-tier') =>
    ({
      id,
      source: 'st8',
      slug,
      title: slug,
      summary: null,
      publishedOn,
      episodeNumber: null,
      durationSeconds: null,
      show: { slug: show, title: show },
      partner: null,
      guests: [],
      audioUrl: '/a',
      audioType: null,
      embed: null,
      embedUrl: null,
      imageUrl: null,
      hasTranscript: false,
    }) as never
  it('sorts newest first with undated last', () => {
    const feed = mergeEpisodes([[ep('a', 'a', '2026-01-01'), ep('b', 'b', null)], [ep('c', 'c', '2026-03-01')]])
    expect(feed.episodes.map((e) => e.slug)).toEqual(['c', 'a', 'b'])
  })
  it('keeps the first source’s slug and renumbers a clash', () => {
    const feed = mergeEpisodes([
      [ep('a', 'same', '2026-01-01')],
      [ep('b', 'same', '2026-02-01'), ep('c', 'same', '2026-03-01')],
    ])
    expect(new Set(feed.episodes.map((e) => e.slug)).size).toBe(3)
    expect(feed.episodes.find((e) => e.id === 'a')!.slug).toBe('same')
  })
  it('drops a repeated id and works with every source empty', () => {
    expect(mergeEpisodes([[ep('a', 'a', null)], [ep('a', 'b', null)]]).episodes).toHaveLength(1)
    expect(mergeEpisodes([[], []])).toMatchObject({ episodes: [], shows: [] })
  })
  it('counts shows and attaches show details', () => {
    const feed = mergeEpisodes(
      [[ep('a', 'a', null, 's1'), ep('b', 'b', null, 's1'), ep('c', 'c', null, 's2')]],
      [{ slug: 's2', title: 's2', description: 'About', imageUrl: null }],
    )
    expect(feed.shows.map((s) => [s.slug, s.count])).toEqual([
      ['s1', 2],
      ['s2', 1],
    ])
    expect(feed.shows[1]!.description).toBe('About')
  })
  it('orders by episode number when dates tie', () => {
    const a = { ...ep('a', 'a', '2026-01-01'), episodeNumber: 1 }
    const b = { ...ep('b', 'b', '2026-01-01'), episodeNumber: 2 }
    expect(compareEpisodes(a, b)).toBeGreaterThan(0)
  })
})
