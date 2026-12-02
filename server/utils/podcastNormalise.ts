/**
 * Pure functions: raw rows from either Directus to the one `PodcastEpisode` shape, and the merge of both sources into
 * the feed. No Nuxt, no network, so tests reach it directly (tests/podcast/).
 */
import { parseDuration, parseEmbedUrl, slugify } from '#shared/podcast'
import type { PodcastEpisode, PodcastFeed, PodcastShow, PodcastShowRef } from '#shared/podcast'

type Row = Record<string, any>

/** The show every ST8-instance episode belongs to (that instance has no shows collection). */
export const ST8_SHOW: PodcastShowRef = { slug: 'rebuilding-so-tier', title: 'Rebuilding So-Tier' }

const text = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed || null
}

/** A Directus date or datetime to `YYYY-MM-DD`, or null when it is not one. */
export function isoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return null
  const d = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : `${match[1]}-${match[2]}-${match[3]}`
}

/** A transcript worth a page: some text left once tags and whitespace are gone. */
export const hasText = (html: string | null | undefined): boolean =>
  !!html && html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\s/g, '').length > 0

export interface NormaliseOptions {
  /** Sanitises rich text (transcript). Injected so this file stays pure. */
  cleanHtml: (html: string | null | undefined) => string | null
  /** A playable URL for a file id on that source. */
  audioUrl: (fileId: string) => string
  imageUrl: (fileId: string) => string
  /** Include the transcript body (the single-episode route) or only whether there is one. */
  withTranscript?: boolean
}

function base(
  source: PodcastEpisode['source'],
  id: string,
  slug: string,
  transcript: string | null,
  o: NormaliseOptions,
): Pick<PodcastEpisode, 'id' | 'source' | 'slug' | 'hasTranscript' | 'transcript'> {
  return {
    id: `${source}:${id}`,
    source,
    slug,
    hasTranscript: hasText(transcript),
    ...(o.withTranscript ? { transcript: transcript } : {}),
  }
}

/** A `podcast_episodes` row from the portal's own Directus (read as the Portal Server account). Null when unusable. */
export function normalisePortalEpisode(row: Row, o: NormaliseOptions): PodcastEpisode | null {
  const title = text(row.title)
  if (!row.id || !title || row.status !== 'published') return null
  const audioId = typeof row.audio === 'string' ? row.audio : text(row.audio?.id)
  const embedUrl = text(row.embed_url)
  const embed = audioId ? null : parseEmbedUrl(embedUrl)
  if (!audioId && !embed) return null // nothing to play
  const show = row.show && typeof row.show === 'object' && row.show.status === 'published' ? row.show : null
  const partner =
    row.partner && typeof row.partner === 'object' && row.partner.status === 'published' && text(row.partner.partner)
      ? row.partner
      : null
  const transcript = o.cleanHtml(text(row.transcript))
  const imageId = typeof row.image === 'string' ? row.image : text(row.image?.id)
  return {
    ...base('portal', String(row.id), slugify(row.slug) || slugify(title) || String(row.id), transcript, o),
    title,
    summary: text(row.summary),
    publishedOn: isoDate(row.published_on),
    episodeNumber: null,
    durationSeconds: parseDuration(row.duration_seconds),
    show:
      show && text(show.title)
        ? { slug: slugify(show.slug) || slugify(show.title), title: String(show.title).trim() }
        : null,
    partner: partner
      ? { id: Number(partner.id), name: String(partner.partner).trim(), slug: text(partner.slug) }
      : null,
    guests: [],
    audioUrl: audioId ? o.audioUrl(audioId) : null,
    audioType: audioId ? 'audio/mpeg' : null,
    embed,
    embedUrl: audioId ? null : embedUrl,
    imageUrl: imageId ? o.imageUrl(imageId) : null,
  }
}

/** A `podcast_episodes` row from the ST8 instance (the existing Rebuilding So-Tier podcast). Null when unusable. */
export function normaliseSt8Episode(row: Row, o: NormaliseOptions): PodcastEpisode | null {
  const title = text(row.title)
  if (row.id == null || !title) return null
  const audioId = text(row.audio_file?.id)
  const embedUrl = text(row.embed_url)
  const embed = audioId ? null : parseEmbedUrl(embedUrl)
  if (!audioId && !embed) return null
  const transcript = o.cleanHtml(text(row.transcript))
  const guests: string[] = (Array.isArray(row.guests) ? row.guests : [])
    .map((g: Row) => text(g?.people_id?.name))
    .filter((n: string | null): n is string => !!n)
  const number = Number(row.episode_number)
  return {
    ...base('st8', String(row.id), slugify(row.url) || slugify(title) || `episode-${row.id}`, transcript, o),
    title,
    summary: text(row.summary),
    publishedOn: isoDate(row.date_published),
    episodeNumber: Number.isInteger(number) && number > 0 ? number : null,
    durationSeconds: parseDuration(row.duration),
    show: ST8_SHOW,
    partner: null,
    guests,
    audioUrl: audioId ? o.audioUrl(audioId) : null,
    audioType: audioId ? text(row.audio_file?.type) || 'audio/mpeg' : null,
    embed,
    embedUrl: audioId ? null : embedUrl,
    imageUrl: text(row.cover_image?.id) ? o.imageUrl(String(row.cover_image.id)) : null,
  }
}

/** Newest first; undated last; then the higher episode number, then title. */
export function compareEpisodes(a: PodcastEpisode, b: PodcastEpisode): number {
  if (a.publishedOn !== b.publishedOn) {
    if (!a.publishedOn) return 1
    if (!b.publishedOn) return -1
    return a.publishedOn < b.publishedOn ? 1 : -1
  }
  if ((a.episodeNumber ?? 0) !== (b.episodeNumber ?? 0)) return (b.episodeNumber ?? 0) - (a.episodeNumber ?? 0)
  return a.title.localeCompare(b.title)
}

export interface ShowInfo extends PodcastShowRef {
  description?: string | null
  imageUrl?: string | null
}

/**
 * Merges the sources into one feed. Order of `lists` decides who keeps a contested slug (the first); a later episode
 * with the same slug gets `-2`, `-3`... so every URL is unique and stable for as long as the sources are. Shows come
 * from the episodes that survive, with the extra detail (description, cover) from `showInfo` when there is any.
 */
export function mergeEpisodes(
  lists: PodcastEpisode[][],
  showInfo: ShowInfo[] = [],
  sources: PodcastFeed['sources'] = { portal: 'ok', st8: 'ok' },
): PodcastFeed {
  const seenIds = new Set<string>()
  const taken = new Set<string>()
  const merged: PodcastEpisode[] = []
  for (const list of lists) {
    for (const episode of list) {
      if (seenIds.has(episode.id)) continue
      seenIds.add(episode.id)
      let slug = episode.slug
      for (let n = 2; taken.has(slug); n++) slug = `${episode.slug}-${n}`
      taken.add(slug)
      merged.push({ ...episode, slug })
    }
  }
  merged.sort(compareEpisodes)

  const info = new Map(showInfo.map((s) => [s.slug, s]))
  const shows = new Map<string, PodcastShow>()
  for (const e of merged) {
    if (!e.show) continue
    const existing = shows.get(e.show.slug)
    if (existing) existing.count++
    else {
      const extra = info.get(e.show.slug)
      shows.set(e.show.slug, {
        slug: e.show.slug,
        title: e.show.title,
        description: extra?.description ?? null,
        imageUrl: extra?.imageUrl ?? null,
        count: 1,
      })
    }
  }
  return {
    shows: [...shows.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)),
    episodes: merged,
    sources,
  }
}
