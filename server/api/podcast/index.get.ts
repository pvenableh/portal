import type { PodcastFeed } from '#shared/podcast'

/** The episode list (newest first) and the shows, from both sources. Transcripts stay out; they come with one episode. */
export default defineEventHandler(async (event): Promise<PodcastFeed> => {
  setHeader(event, 'cache-control', 'public, s-maxage=300, stale-while-revalidate=3600')
  const feed = await getPodcastFeed()
  return { ...feed, episodes: feed.episodes.map(({ transcript: _t, ...rest }) => rest) }
})
