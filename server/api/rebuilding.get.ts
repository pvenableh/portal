import type { RebuildingContent } from '#shared/rebuilding'
import { REBUILDING_FALLBACK } from '#shared/rebuilding'

type Row = Record<string, any>

const INFRASTRUCTURE = /infrastructure/i

/**
 * The Rebuilding So-Tier page's content. Text comes from the typed fallback (see shared/rebuilding/index.ts) until a
 * content collection exists; two things are read from Directus today, both with the public role:
 * - the hero: a `pages` row whose `page` or `url` is `rebuilding-so-tier` overrides the caption and background image;
 * - the infrastructure investments: a count and three examples from `projects` (the real, published figures).
 * Housing has no category in `projects`, so no housing figure is shown.
 */
export default defineCachedEventHandler(async (): Promise<RebuildingContent> => {
  const config = useRuntimeConfig()
  const content = structuredClone(REBUILDING_FALLBACK)

  const [pages, projects] = await Promise.all([
    readCollection<Row>('pages', {
      fields: ['page', 'url', 'caption', 'background_image', 'title_word'],
      filter: { status: { _eq: 'published' } },
      limit: -1,
    }).catch(() => [] as Row[]),
    readCollection<Row>('projects', {
      fields: ['id', 'name', 'category', 'sponsor', 'year_awarded', 'total_amount_awarded'],
      filter: { status: { _neq: 'archived' } },
      sort: ['-year_awarded', 'name'],
      limit: -1,
    }).catch(() => [] as Row[]),
  ])

  const row = pages.find((p) => p.page === 'rebuilding-so-tier' || p.url === 'rebuilding-so-tier')
  if (row) {
    const caption =
      typeof row.caption === 'string'
        ? row.caption
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
        : ''
    if (caption) {
      content.hero.caption = caption
      content.hero.placeholder = false
    }
    if (typeof row.background_image === 'string') {
      content.hero.imageUrl = `${config.public.directusUrl}/assets/${row.background_image}?key=large`
    }
  }

  const infra = projects.filter((p) => INFRASTRUCTURE.test(String(p.category ?? '')))
  return {
    ...content,
    investments: {
      count: infra.length,
      examples: infra.slice(0, 3).map((p) => ({
        id: Number(p.id),
        name: String(p.name),
        sponsor: p.sponsor ?? null,
        yearAwarded: p.year_awarded ?? null,
        amount: p.total_amount_awarded ?? null,
      })),
    },
  }
}, readCache)
