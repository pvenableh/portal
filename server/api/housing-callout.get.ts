import { createDirectus, readSingleton, rest } from '@directus/sdk'
import type { HousingCallout } from '#shared/housing'
import { st8Url } from '../utils/podcastSources'

/**
 * The home-page Housing callout, mirrored from the ST8 website so staff edit it in one place: the ST8 Directus
 * `housing_page` banner fields (Site Pages > Housing > Home Page Banner: on/off, title, text, image). Read-only and public
 * (no token). It links to the program page on the ST8 website (ST8_SITE_URL, default https://southerntier8.org).
 * Answers null (callout hidden) when ST8_DIRECTUS_URL is unset, the banner is switched off, or the read fails.
 */
export default defineCachedEventHandler(async (): Promise<HousingCallout | null> => {
  const base = st8Url()
  if (!base) return null
  const site = (process.env.ST8_SITE_URL?.trim() || 'https://southerntier8.org').replace(/\/$/, '')
  try {
    const row = (await createDirectus(base)
      .with(rest())
      .request(
        readSingleton(
          'housing_page' as never,
          {
            fields: ['banner_show', 'banner_image', 'banner_title', 'banner_text', 'title', 'page_image'],
          } as never,
        ),
      )) as Record<string, unknown>
    if (!row || row.banner_show === false) return null
    const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
    const image = clean(row.banner_image) || clean(row.page_image)
    return {
      title: clean(row.banner_title) || clean(row.title) || 'Housing',
      text: clean(row.banner_text),
      imageUrl: image ? `${base}/assets/${encodeURIComponent(image)}?width=1600&quality=80` : null,
      href: `${site}/economic-development-programs/housing`,
    }
  } catch (error) {
    console.error('[housing] could not read the ST8 housing banner', (error as Error)?.message ?? error)
    return null
  }
}, readCache)
