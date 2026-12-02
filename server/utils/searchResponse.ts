import type { SearchGroup, SearchKind, SearchResponse, SearchResult } from '#shared/search'
import { SEARCH_KIND_LABEL, SEARCH_KIND_ORDER } from '#shared/search'

/** Per type, how many hits a response keeps. Regional assets are a long tail of names, so they get fewer. */
const PER_GROUP = 5
const PER_GROUP_ASSET = 3

/**
 * Groups ranked hits by type, best group first (ties fall back to SEARCH_KIND_ORDER), each group capped. `max` caps the
 * whole response, applied after grouping so a long tail of one type cannot push the others out.
 */
export function groupResults(results: SearchResult[], max: number): SearchGroup[] {
  const byKind = new Map<SearchKind, SearchResult[]>()
  for (const r of results) {
    const cap = r.kind === 'asset' ? PER_GROUP_ASSET : PER_GROUP
    const list = byKind.get(r.kind) ?? []
    if (list.length < cap) byKind.set(r.kind, [...list, r])
  }
  const groups: SearchGroup[] = [...byKind].map(([kind, list]) => ({
    kind,
    label: SEARCH_KIND_LABEL[kind],
    results: list,
  }))
  groups.sort(
    (a, b) =>
      b.results[0]!.score - a.results[0]!.score ||
      SEARCH_KIND_ORDER.indexOf(a.kind) - SEARCH_KIND_ORDER.indexOf(b.kind),
  )
  let left = max
  for (const g of groups) {
    g.results = g.results.slice(0, left)
    left -= g.results.length
  }
  return groups.filter((g) => g.results.length)
}

export function buildResponse(
  query: string,
  ranked: SearchResult[],
  suggestions: string[],
  max: number,
): SearchResponse {
  const groups = groupResults(ranked, max)
  return { query, results: groups.flatMap((g) => g.results), groups, suggestions }
}
