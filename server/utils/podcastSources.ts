/**
 * Where the podcast comes from, read-only (GET only, nothing here writes):
 *
 * 1. The portal's own Directus: `podcast_shows` and `podcast_episodes`, published rows only. The public role cannot read
 *    them, so this runs as the Portal Server account (DIRECTUS_SERVER_TOKEN). With no token the source is off.
 * 2. The ST8 website's Directus: the existing "Rebuilding So-Tier" episodes. They are publicly readable, so no token is
 *    needed: the source is on when ST8_DIRECTUS_URL is set (https://manage.southerntier8.org) and off otherwise.
 *    ST8_DIRECTUS_TOKEN is optional and only for the day that instance stops allowing public reads. Never use the ST8
 *    site's own token for it: ask for a read-only one.
 *
 * Either source being empty, off or failing leaves the other working. The merged feed is held in memory for five
 * minutes (stale served if a refresh fails), so the list, the episode page and the audio proxy share one read.
 */
import { createDirectus, readItems, rest, staticToken } from '@directus/sdk'
import type { PodcastEpisode, PodcastFeed } from '#shared/podcast'
import { cleanRichText } from './manageHtml'
import { mergeEpisodes, normalisePortalEpisode, normaliseSt8Episode, type ShowInfo } from './podcastNormalise'
import { readServer } from './searchData'

const TTL = 5 * 60 * 1000

export const st8Url = (): string | null => {
  const raw = process.env.ST8_DIRECTUS_URL?.trim().replace(/\/$/, '')
  return raw && /^https?:\/\//.test(raw) ? raw : null
}

export const PORTAL_AUDIO_PATH = '/api/podcast/audio/'

async function readPortal(): Promise<{ episodes: PodcastEpisode[]; shows: ShowInfo[] } | null> {
  const base = useRuntimeConfig().public.directusUrl as string
  const rows = await readServer('podcast_episodes', {
    fields: [
      'id',
      'status',
      'slug',
      'title',
      'summary',
      'audio',
      'embed_url',
      'duration_seconds',
      'published_on',
      'image',
      'transcript',
      'show.id',
      'show.status',
      'show.title',
      'show.slug',
      'partner.id',
      'partner.status',
      'partner.partner',
      'partner.slug',
    ],
    filter: { status: { _eq: 'published' } },
    sort: ['-published_on', 'title'],
    limit: -1,
  })
  if (rows === null) return null
  const showRows =
    (await readServer('podcast_shows', {
      fields: ['title', 'slug', 'description', 'cover'],
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }).catch(() => null)) ?? []
  const options = {
    cleanHtml: cleanRichText,
    audioUrl: (id: string) => `${PORTAL_AUDIO_PATH}${id}`,
    imageUrl: (id: string) => `${base}/assets/${id}?width=640&quality=80`,
    withTranscript: true,
  }
  return {
    episodes: rows.map((r) => normalisePortalEpisode(r, options)).filter((e): e is PodcastEpisode => !!e),
    shows: showRows.map((s) => ({
      slug: String(s.slug ?? ''),
      title: String(s.title ?? ''),
      description: typeof s.description === 'string' ? s.description : null,
      imageUrl: s.cover ? `${base}/assets/${s.cover}?width=640&quality=80` : null,
    })),
  }
}

async function readSt8(): Promise<PodcastEpisode[] | null> {
  const url = st8Url()
  if (!url) return null
  const token = process.env.ST8_DIRECTUS_TOKEN?.trim()
  const client = token ? createDirectus(url).with(staticToken(token)).with(rest()) : createDirectus(url).with(rest())
  const rows = (await client.request(
    readItems(
      'podcast_episodes' as never,
      {
        fields: [
          'id',
          'title',
          'url',
          'episode_number',
          'date_published',
          'summary',
          'duration',
          'embed_url',
          'transcript',
          'audio_file.id',
          'audio_file.type',
          'cover_image.id',
          'guests.people_id.name',
        ],
        filter: { status: { _eq: 'published' } },
        sort: ['-date_published'],
        limit: -1,
      } as never,
    ),
  )) as unknown as Record<string, any>[]
  const options = {
    cleanHtml: cleanRichText,
    audioUrl: (id: string) => `${url}/assets/${id}`,
    imageUrl: (id: string) => `${url}/assets/${id}?width=640&quality=80`,
    withTranscript: true,
  }
  return rows.map((r) => normaliseSt8Episode(r, options)).filter((e): e is PodcastEpisode => !!e)
}

async function load(): Promise<PodcastFeed> {
  const sources: PodcastFeed['sources'] = { portal: 'off', st8: 'off' }
  const [portal, st8] = await Promise.all([
    readPortal().then(
      (r) => {
        sources.portal = r ? 'ok' : 'off'
        return r
      },
      (error) => {
        sources.portal = 'error'
        console.error('[podcast] portal episodes could not be read', error?.message ?? error)
        return null
      },
    ),
    readSt8().then(
      (r) => {
        sources.st8 = r ? 'ok' : 'off'
        return r
      },
      (error) => {
        sources.st8 = 'error'
        console.error('[podcast] ST8 episodes could not be read', error?.message ?? error)
        return null
      },
    ),
  ])
  // The ST8 episodes come first, so they keep a contested slug: they are the long-standing URLs.
  return mergeEpisodes([st8 ?? [], portal?.episodes ?? []], portal?.shows ?? [], sources)
}

let held: { at: number; feed: PodcastFeed } | null = null
let inflight: Promise<PodcastFeed> | null = null

/** The merged feed with transcripts included. Routes strip what the list does not need. */
export async function getPodcastFeed(): Promise<PodcastFeed> {
  if (held && Date.now() - held.at < TTL) return held.feed
  inflight ??= load()
    .then((feed) => {
      // A refresh where every source that was up now fails keeps the older answer instead of emptying the page.
      const failed = Object.values(feed.sources).includes('error')
      if (failed && held && feed.episodes.length < held.feed.episodes.length) return held.feed
      held = { at: Date.now(), feed }
      return feed
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** Test hook. */
export function resetPodcastCache() {
  held = null
  inflight = null
}
