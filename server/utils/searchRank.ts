/**
 * Tokenising, ranking, completions and "related" for the search index. Pure functions over `SearchEntry[]`: nothing here
 * reads Directus or Nitro, so tests import it directly. The index itself is built in searchIndex.ts.
 *
 * A visitor types a sentence ("we need help finding a site for my business"), not a keyword, so matching is word by
 * word and weighted by where the word was found: the row's `need` line and `search_phrases` count most, then its title,
 * then the group it sits under, then body text.
 */
import type { SearchKind, SearchResult } from '#shared/search'

export interface SearchEntry extends Omit<SearchResult, 'score' | 'matched'> {
  /** Everything searchable, already normalised, one bucket per weight. */
  haystacks: { text: string; weight: number }[]
  /** The search phrases as staff wrote them, so a result can say which one matched. */
  phrases?: string[]
  /** Readable plain text for Ask SO-TIER. Never sent to the browser. */
  context?: string
  /** The row's title and search phrases as written, offered as completions while typing. */
  completions?: string[]
  /** The row's own words for finding related rows. */
  about?: string
}

/** Words that carry no signal in "we need help finding a site". */
const STOPWORDS = new Set(
  (
    'a about am an and any are as at be been but by can do does for from get getting have help how i if im in is it its ' +
    'me my need needs of on or our out so some that the their them there they this to up us want was we what when where ' +
    'which who will with you your looking find finding'
  ).split(' '),
)

export const norm = (value: unknown): string =>
  String(value ?? '')
    .toLowerCase()
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/g, ' ')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function tokenize(query: string): string[] {
  const words = norm(query).split(' ').filter(Boolean)
  // Numerals survive the length filter: a year is often the most specific word.
  const useful = words.filter((w) => (w.length > 2 || /^\d+$/.test(w)) && !STOPWORDS.has(w))
  // An all-stopword query ("help") still deserves an attempt.
  return (useful.length ? useful : words).slice(0, 12)
}

/** How much a hit in each field is worth. */
export const WEIGHT = { need: 6, phrases: 5, title: 4, parent: 2, body: 1 }

/**
 * Service and journey rows are the "start here" answer to a vague need, so they sit above the content that happens to
 * share a word with the query. Regional assets (937 rows of names) sit below everything.
 */
export const KIND_WEIGHT: Record<SearchKind, number> = {
  journey: 1.8,
  service: 1.7,
  partner: 1.1,
  opportunity: 1.0,
  project: 0.95,
  industry: 0.95,
  podcast: 0.95,
  event: 0.9,
  news: 0.85,
  page: 0.8,
  asset: 0.6,
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The phrases in `list` that contain any query word, best first, at most two. */
function matchedPhrases(list: string[] | undefined, tokens: string[], wholeWord: Map<string, RegExp>): string[] {
  if (!list?.length) return []
  const hits: { phrase: string; score: number }[] = []
  for (const phrase of list) {
    const text = norm(phrase)
    let score = 0
    for (const token of tokens) if (text.includes(token)) score += wholeWord.get(token)!.test(text) ? 1 : 0.4
    if (score) hits.push({ phrase, score })
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((h) => h.phrase)
}

export function rank(entries: SearchEntry[], query: string, limit: number): SearchResult[] {
  const tokens = tokenize(query)
  if (!tokens.length) return []
  const phrase = norm(query)
  const wholeWord = new Map(tokens.map((t) => [t, new RegExp(`\\b${escape(t)}\\b`)]))

  const scored: SearchResult[] = []
  for (const entry of entries) {
    let score = 0
    for (const { text, weight } of entry.haystacks) {
      if (!text) continue
      for (const token of tokens) {
        if (!text.includes(token)) continue
        // Whole-word hits beat hits inside a longer word ("plan" in "planet").
        score += weight * (wholeWord.get(token)!.test(text) ? 1 : 0.4)
      }
      // The whole query appearing as it was typed is a strong signal.
      if (phrase.length > 6 && text.includes(phrase)) score += weight * 2
    }
    if (score <= 0) continue
    const matched = matchedPhrases(entry.phrases, tokens, wholeWord)
    const { haystacks: _h, phrases: _p, context: _c, completions: _co, about: _a, ...visible } = entry
    scored.push({
      ...visible,
      ...(matched.length ? { matched } : {}),
      score: Math.round(score * KIND_WEIGHT[entry.kind] * 100) / 100,
    })
  }

  return scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit)
}

/**
 * Completions while typing: up to `limit` titles and search phrases that the query is the start of, or that have a word
 * starting with it. A prefix match over the index already in memory, so it costs no Directus request.
 */
export function suggest(entries: SearchEntry[], query: string, limit = 3): string[] {
  const q = norm(query)
  if (q.length < 2) return []
  const found = new Map<string, { text: string; rank: number }>()
  for (const entry of entries) {
    for (const text of entry.completions ?? []) {
      const n = norm(text)
      if (!n || n === q || found.has(n)) continue
      // 0: the whole text starts with the query; 1: a later word in it does.
      const position = n.startsWith(q) ? 0 : n.includes(` ${q}`) ? 1 : -1
      if (position < 0) continue
      found.set(n, { text, rank: position })
    }
  }
  return [...found.values()]
    .sort((a, b) => a.rank - b.rank || a.text.length - b.text.length || a.text.localeCompare(b.text))
    .slice(0, limit)
    .map((s) => s.text)
}

/**
 * Related rows for a page: the highest-scoring other rows for the page's own title, need and phrases. Assets are left
 * out (a hundred similar names), and so is any row at the same address. Nothing for an address the index does not hold.
 */
export function related(entries: SearchEntry[], url: string, limit = 3): SearchResult[] {
  const self = entries.find((e) => e.url === url)
  if (!self?.about) return []
  const others = entries.filter((e) => e.url !== url && e.kind !== 'asset')
  return rank(others, self.about, limit)
}
