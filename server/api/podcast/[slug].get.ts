import { z } from 'zod'
import type { PodcastEpisode } from '#shared/podcast'

const params = z.object({
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
})

/** One episode with its transcript, and the two neighbours for "previous / next". 404 for an unknown slug. */
export default defineEventHandler(
  async (event): Promise<{ episode: PodcastEpisode; newer: PodcastEpisode | null; older: PodcastEpisode | null }> => {
    const parsed = params.safeParse({ slug: getRouterParam(event, 'slug') })
    if (!parsed.success) throw createError({ statusCode: 404, statusMessage: 'Episode not found' })
    const { episodes } = await getPodcastFeed()
    const index = episodes.findIndex((e) => e.slug === parsed.data.slug)
    if (index === -1) throw createError({ statusCode: 404, statusMessage: 'Episode not found' })
    setHeader(event, 'cache-control', 'public, s-maxage=300, stale-while-revalidate=3600')
    const lite = (e: PodcastEpisode | undefined): PodcastEpisode | null => {
      if (!e) return null
      const { transcript: _t, ...rest } = e
      return rest
    }
    return { episode: episodes[index]!, newer: lite(episodes[index - 1]), older: lite(episodes[index + 1]) }
  },
)
