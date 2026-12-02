/**
 * GET /api/search/prompts
 *
 * Example questions for the empty search state: the published journeys' questions first, then service `need` lines, then
 * built-in examples until staff have written their own. At most eight. Cached like the other read routes.
 */
import type { SearchPrompt } from '#shared/search'
import { BUILTIN_PROMPTS } from '../../utils/searchDefaults'

export default defineCachedEventHandler(async (): Promise<SearchPrompt[]> => {
  const entries = await getSearchIndex().catch(() => [])
  const journeys: SearchPrompt[] = entries
    .filter((e) => e.kind === 'journey')
    .map((e) => ({ text: e.title, url: e.url, kind: 'journey' as const }))
  // Only `need` lines staff wrote: the built-in phrases are search aids, not example sentences.
  const data = await getServiceData().catch(() => ({ services: [], partners: [] }))
  const needs: SearchPrompt[] = data.services
    .filter((s) => s.need)
    .map((s) => ({ text: s.need!, url: `/partners?need=${s.slug}`, kind: 'service' as const }))
  const seen = new Set<string>()
  return [...journeys, ...needs, ...BUILTIN_PROMPTS]
    .filter((p) => !seen.has(p.text.toLowerCase()) && seen.add(p.text.toLowerCase()))
    .slice(0, 8)
}, readCache)
