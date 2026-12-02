/**
 * Podcast types and the pure helpers both the server and the pages use: the one episode shape every source is
 * normalised to, embed URL parsing (YouTube, Spotify, Vimeo), durations and routes.
 */

export type EpisodeSource = 'portal' | 'st8'

export interface PodcastShowRef {
  slug: string
  title: string
}

export interface PodcastPartnerRef {
  id: number
  name: string
  /** Null when the partner has no slug yet: the credit shows without a link. */
  slug: string | null
}

export type EmbedKind = 'youtube' | 'spotify' | 'vimeo'

export interface ParsedEmbed {
  kind: EmbedKind
  /** The iframe URL. Loaded only after a click. */
  src: string
  /** Fixed iframe height in px (Spotify); null means 16:9. */
  height: number | null
}

export interface PodcastEpisode {
  /** `portal:<uuid>` or `st8:<id>`; unique across sources. */
  id: string
  source: EpisodeSource
  /** Unique across sources (the merge makes it so). Used in `/rebuilding-so-tier/podcast/<slug>`. */
  slug: string
  title: string
  /** Plain text. */
  summary: string | null
  /** ISO date (YYYY-MM-DD) or null. */
  publishedOn: string | null
  episodeNumber: number | null
  durationSeconds: number | null
  show: PodcastShowRef | null
  partner: PodcastPartnerRef | null
  /** Names of guests (ST8 episodes). */
  guests: string[]
  /** A playable file URL (same origin for portal files), or null. */
  audioUrl: string | null
  audioType: string | null
  embed: ParsedEmbed | null
  /** The original embed link, for the "open on YouTube/Spotify" fallback. */
  embedUrl: string | null
  imageUrl: string | null
  hasTranscript: boolean
  /** Sanitised HTML. Only on the single-episode route. */
  transcript?: string | null
}

export interface PodcastShow extends PodcastShowRef {
  description: string | null
  imageUrl: string | null
  count: number
}

export interface PodcastFeed {
  shows: PodcastShow[]
  /** Newest first. Never includes transcripts. */
  episodes: PodcastEpisode[]
  /** Which sources answered, for staff and tests. */
  sources: { portal: 'ok' | 'off' | 'error'; st8: 'ok' | 'off' | 'error' }
}

export const PODCAST_BASE = '/rebuilding-so-tier/podcast'
export const episodePath = (slug: string) => `${PODCAST_BASE}/${encodeURIComponent(slug)}`

/** Lower-case, hyphenated, ASCII; empty when nothing usable is left. */
export function slugify(input: string | null | undefined): string {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * Turns a pasted link into the player URL for YouTube, Spotify or Vimeo. Anything else (including a malformed URL or
 * a non-https scheme) is null: the page then shows a plain "open" link and never an iframe.
 */
export function parseEmbedUrl(raw: string | null | undefined): ParsedEmbed | null {
  if (!raw) return null
  let link: URL
  try {
    link = new URL(raw.trim())
  } catch {
    return null
  }
  if (link.protocol !== 'https:' && link.protocol !== 'http:') return null
  const host = link.hostname.replace(/^www\.|^m\./, '')
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? link.pathname.slice(1).split('/')[0]
        : link.searchParams.get('v') || /^\/(?:embed|shorts|live)\/([\w-]+)/.exec(link.pathname)?.[1]
    if (!id || !/^[\w-]{6,}$/.test(id)) return null
    return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, height: null }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = /^\/(?:video\/)?(\d+)(?:\/(\w+))?/.exec(link.pathname)
    if (!match) return null
    const hash = match[2] || link.searchParams.get('h')
    return {
      kind: 'vimeo',
      src: `https://player.vimeo.com/video/${match[1]}?autoplay=1&dnt=1${hash ? `&h=${hash}` : ''}`,
      height: null,
    }
  }
  if (host === 'open.spotify.com') {
    const match = /^\/(?:embed\/)?(?:intl-[a-z-]+\/)?(episode|show|track|playlist)\/(\w+)/.exec(link.pathname)
    if (!match) return null
    return {
      kind: 'spotify',
      src: `https://open.spotify.com/embed/${match[1]}/${match[2]}?autoplay=1`,
      height: match[1] === 'episode' || match[1] === 'track' ? 152 : 352,
    }
  }
  return null
}

/** "42:10", "1:02:03" or "42" (minutes) to seconds; anything else null. */
export function parseDuration(value: string | number | null | undefined): number | null {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : null
  const text = value.trim()
  if (/^\d+$/.test(text)) return Number(text) * 60
  const parts = text.split(':')
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null
  const [s = 0, m = 0, h = 0] = parts.map(Number).reverse()
  const total = h * 3600 + m * 60 + s
  return total > 0 ? total : null
}

/** 3723 → "1:02:03", 754 → "12:34". */
export function formatClock(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '0:00'
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/** "42 min", "1 hr 5 min": for cards, where a clock reads like a timestamp. */
export function formatLength(seconds: number | null | undefined): string {
  if (!seconds || seconds < 60) return seconds ? `${seconds} sec` : ''
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} hr ${m} min` : `${h} hr`
}

/** "2026-03-09" → "March 9, 2026". Fixed to UTC so a server and a browser in any zone print the same day. */
export function formatEpisodeDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
}
