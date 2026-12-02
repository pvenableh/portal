import type { ManageUpload } from '#shared/types/manage'
import { MEDIA_USES, type MediaUse } from '../../utils/manageMedia'

// POST /api/manage/media (multipart: `file`, `use` = events | news | logos | opportunities | podcasts | promotions):
// one image or MP3. Size and real type checked by bytes; images re-encoded without metadata; stored by the server
// account in the use's folder. Returns the file id and the ticket a form must send to attach it.
export default defineEventHandler(async (event): Promise<ManageUpload> => {
  const ctx = await manageContext(event)
  await manageLimit(ctx, 'upload')

  const declared = Number(getRequestHeader(event, 'content-length') ?? 0)
  const max = Math.max(MEDIA_MAX.image, MEDIA_MAX.audio)
  if (declared > max + 64 * 1024) throw createError({ statusCode: 413, message: 'That file is too large.' })
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename !== undefined)
  const use = parts?.find((p) => p.name === 'use')?.data.toString('utf8') as MediaUse | undefined
  if (!use || !MEDIA_USES.includes(use)) throw createError({ statusCode: 400, message: 'Say what the file is for.' })
  if (!file?.data.length) throw createError({ statusCode: 400, message: 'Choose a file to upload.' })

  if (sniffImage(file.data)) {
    if (file.data.length > MEDIA_MAX.image)
      throw createError({ statusCode: 413, message: `Choose an image under ${MEDIA_MAX.image / 1024 / 1024} MB.` })
    const image = await encodeManageImage(file.data)
    const id = await uploadManageFile(image.buffer, {
      use,
      type: 'image/webp',
      filename: 'image.webp',
      title: 'SO-TIER submission image',
    })
    return { id, ticket: mediaTicket(id, ctx.me, 'image'), kind: 'image' }
  }
  if (use === 'podcasts' && sniffMp3(file.data)) {
    if (file.data.length > MEDIA_MAX.audio) {
      throw createError({
        statusCode: 413,
        message: `Choose an MP3 under ${MEDIA_MAX.audio / 1024 / 1024} MB, or use a YouTube or Spotify link.`,
      })
    }
    const id = await uploadManageFile(file.data, {
      use,
      type: 'audio/mpeg',
      filename: 'episode.mp3',
      title: 'SO-TIER podcast episode',
    })
    return { id, ticket: mediaTicket(id, ctx.me, 'audio'), kind: 'audio' }
  }
  throw createError({
    statusCode: 415,
    message: use === 'podcasts' ? 'Use an MP3, or a JPEG, PNG or WebP image.' : 'Use a JPEG, PNG or WebP image.',
  })
})
