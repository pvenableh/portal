import { createHmac, timingSafeEqual } from 'node:crypto'
import { readFolders, uploadFiles } from '@directus/sdk'
import { MANAGE_LIMITS } from '#shared/utils/manage'

// /manage uploads (POST /api/manage/media), after Insider's post images. Images are re-encoded by sharp (≤2000px WebP,
// rotation applied, all metadata dropped, so a phone photo's GPS position never reaches Directus, whose files are
// publicly readable). Audio is checked to be an MP3 by its bytes and size-limited; it isn't re-encoded. Files are
// uploaded by the Portal Server account into the folder for their use (MEDIA_FOLDER_NAMES, or NUXT_MANAGE_FOLDERS_*).
//
// An upload returns a ticket: an HMAC over (file, person, expiry) keyed by the session password. A form attaches a new
// file only by ticket, so nobody can attach a file they didn't upload (resolveFileField).

const TICKET_MS = 24 * 3600_000

export const MEDIA_USES = ['events', 'news', 'logos', 'opportunities', 'podcasts', 'promotions'] as const
export type MediaUse = (typeof MEDIA_USES)[number]

/** The Directus folder each use goes in, by name, when no id is configured. Missing folders mean the Files root. */
const MEDIA_FOLDER_NAMES: Record<MediaUse, string> = {
  events: 'Events',
  news: 'News',
  logos: 'Logos',
  opportunities: 'Development Opportunities',
  podcasts: 'Podcasts',
  promotions: 'Featured',
}

let folderCache: { at: number; byName: Map<string, string> } | null = null

/** The folder id for a use: runtime config, else the folder with the matching name, else null (the root). */
export async function mediaFolder(use: MediaUse): Promise<string | null> {
  const configured = (useRuntimeConfig().manage as { folders?: Record<string, string> } | undefined)?.folders?.[use]
  if (configured) return configured
  if (!folderCache || Date.now() - folderCache.at > 3600_000) {
    try {
      const folders = await getDirectus().request(readFolders({ fields: ['id', 'name'], limit: -1 }))
      folderCache = {
        at: Date.now(),
        byName: new Map(folders.map((f) => [String(f.name).toLowerCase(), String(f.id)])),
      }
    } catch (err) {
      console.warn('[manage] folders not read; uploading to the Files root:', directusError(err).message ?? err)
      return null
    }
  }
  return folderCache.byName.get(MEDIA_FOLDER_NAMES[use].toLowerCase()) ?? null
}

function ticketKey() {
  const secret =
    (useRuntimeConfig().session as { password?: string } | undefined)?.password || process.env.NUXT_SESSION_PASSWORD
  if (!secret) throw createError({ statusCode: 500, message: 'NUXT_SESSION_PASSWORD is not configured.' })
  return secret
}

const mac = (payload: string) =>
  createHmac('sha256', ticketKey()).update(`portal-manage-media:${payload}`).digest('base64url')

export function mediaTicket(fileId: string, userId: string, kind: 'image' | 'audio'): string {
  const expires = Date.now() + TICKET_MS
  return `${fileId}.${kind}.${expires}.${mac(`${fileId}:${userId}:${kind}:${expires}`)}`
}

/** The file id a ticket vouches for, if it's this person's, of this kind, and unexpired. */
export function readMediaTicket(ticket: string, userId: string, kind: 'image' | 'audio'): string | null {
  const [fileId, k, expires, sig, extra] = ticket.split('.')
  if (extra !== undefined || !fileId || !isUuid(fileId) || k !== kind || !expires || !sig) return null
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return null
  const want = Buffer.from(mac(`${fileId}:${userId}:${kind}:${expires}`))
  const got = Buffer.from(sig)
  return want.length === got.length && timingSafeEqual(want, got) ? fileId : null
}

/**
 * What to store in a file field: unchanged (the id already on the row), a new file (a valid ticket), or nothing (null).
 * Anything else is refused: a form can't point a field at someone else's file.
 */
export function resolveFileField(
  value: string | null | undefined,
  current: string | null | undefined,
  userId: string,
  kind: 'image' | 'audio',
): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (current && value === current) return current
  const id = readMediaTicket(value, userId, kind)
  if (!id)
    throw createError({
      statusCode: 400,
      data: { field: kind },
      message: 'That file upload has expired. Upload it again.',
    })
  return id
}

/** MP3 by its bytes: an ID3 tag, or an MPEG audio frame sync. */
export function sniffMp3(data: Uint8Array): boolean {
  if (data[0] === 0x49 && data[1] === 0x44 && data[2] === 0x33) return true
  return data[0] === 0xff && (data[1]! & 0xe0) === 0xe0
}

/** Re-encode an image: rotation applied, at most `max` px, WebP, no metadata. */
export async function encodeManageImage(data: Uint8Array, max = 2000) {
  const { default: sharp } = await import('sharp')
  try {
    const { data: buffer, info } = await sharp(data, { limitInputPixels: 60_000_000, failOn: 'error' })
      .rotate()
      .resize(max, max, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true })
    return { buffer, width: info.width, height: info.height }
  } catch {
    throw createError({ statusCode: 400, message: 'That image couldn’t be read. Try a JPEG, PNG or WebP image.' })
  }
}

/** Upload with the server account. Titles stay generic: no names, no user ids. */
export async function uploadManageFile(
  data: Uint8Array,
  opts: { use: MediaUse; type: 'image/webp' | 'audio/mpeg'; filename: string; title: string },
): Promise<string> {
  const form = new FormData()
  const folder = await mediaFolder(opts.use)
  if (folder) form.append('folder', folder)
  form.append('title', opts.title)
  form.append('file', new Blob([new Uint8Array(data)], { type: opts.type }), opts.filename)
  const file = await getDirectus().request(uploadFiles(form))
  const id = (file as { id?: string })?.id
  if (!id) throw createError({ statusCode: 502, message: 'The upload didn’t return a file.' })
  return id
}

export const MEDIA_MAX = { image: MANAGE_LIMITS.imageBytes, audio: MANAGE_LIMITS.audioBytes }
