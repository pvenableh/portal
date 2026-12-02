import { sendStream, setResponseStatus } from 'h3'
import { PORTAL_AUDIO_PATH, getPodcastFeed } from '../../../utils/podcastSources'
import { serverToken } from '../../../utils/searchData'

/**
 * Streams an uploaded episode's MP3 from the portal's Directus. Files uploaded through /manage are not readable by the
 * public role, so the browser cannot use Directus's asset URL; this reads them as the Portal Server account instead.
 * It answers only for files that belong to a published episode (so it cannot be used to read other files) and passes
 * `Range` through, which is what lets the player seek.
 */
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  const { episodes } = await getPodcastFeed()
  if (!episodes.some((e) => e.audioUrl === `${PORTAL_AUDIO_PATH}${id}`)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const token = serverToken()
  if (!token) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  const headers: Record<string, string> = { authorization: `Bearer ${token}` }
  const range = getRequestHeader(event, 'range')
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.range = range
  const base = useRuntimeConfig().public.directusUrl as string
  const upstream = await fetch(`${base}/assets/${id}`, { headers, method: 'GET' }).catch(() => null)
  if (!upstream || !(upstream.status === 200 || upstream.status === 206) || !upstream.body) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  setResponseStatus(event, upstream.status)
  for (const name of ['content-length', 'content-range']) {
    const value = upstream.headers.get(name)
    if (value) setHeader(event, name, value)
  }
  const type = upstream.headers.get('content-type') ?? ''
  setHeader(event, 'content-type', type.startsWith('audio/') ? type : 'audio/mpeg')
  setHeader(event, 'accept-ranges', 'bytes')
  setHeader(event, 'cache-control', 'public, max-age=86400')
  setHeader(event, 'x-content-type-options', 'nosniff')
  return sendStream(event, upstream.body)
})
