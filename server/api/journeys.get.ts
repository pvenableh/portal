/**
 * GET /api/journeys: the published "I want to…" questions staff manage in Directus, in their sort order. Read as the
 * Portal Server account (the public role cannot read `journeys`); empty when no server token is configured.
 */
import type { JourneySummary } from '#shared/search'

export default defineCachedEventHandler(async (): Promise<JourneySummary[]> => {
  try {
    const rows = await readServer('journeys', {
      fields: ['id', 'question', 'description', 'icon', 'destination', 'next_step_label', 'next_step_url', 'sort'],
      filter: { status: { _eq: 'published' } },
      sort: ['sort'],
      limit: -1,
    })
    return (rows ?? [])
      .filter((r) => r.question && r.destination)
      .map((r) => ({
        id: r.id,
        question: r.question,
        description: r.description ?? null,
        icon: r.icon ?? null,
        destination: r.destination,
        nextStepLabel: r.next_step_label ?? null,
        nextStepUrl: r.next_step_url ?? null,
      }))
  } catch (error) {
    console.error('[journeys] read failed', (error as Error)?.message)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
}, readCache)
