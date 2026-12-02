/**
 * The search index behind /api/search, /api/ask and the related lists. Ported from the ST8 site's searchIndex.ts.
 *
 * Everything searched is a few thousand short rows, so each collection is read once and ranked in memory (see
 * searchRank.ts). That buys what a per-request `_icontains` filter cannot: `search_phrases` is a JSON list Directus cannot
 * usefully filter on, and visitors type sentences, so matching is word by word and weighted.
 *
 * The index lives in module scope for INDEX_TTL and is rebuilt on the next request after that. Concurrent requests
 * share one build, and a failed rebuild serves the old index. Each collection is read on its own, so one refused read
 * does not take search down. Published rows only. Regional assets (937 rows) keep name, category and county only.
 */
import { WEIGHT as W, norm, type SearchEntry } from './searchRank'
import { SERVICE_DEFAULTS, STATIC_PAGES } from './searchDefaults'
import { getServiceData, readPublic, readServer, type Row } from './searchData'

const INDEX_TTL = 5 * 60 * 1000

let cache: { at: number; entries: SearchEntry[] } | null = null
let inflight: Promise<SearchEntry[]> | null = null

const removeTags = (value: string) => value.replace(/<[^>]+>/g, ' ')

/** Plain text for the line under a result: tags and entities removed, whitespace collapsed, cut at a word. */
export const blurb = (value: unknown, max = 160): string | undefined => {
  const text = removeTags(String(value ?? ''))
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text ? (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`) : undefined
}

/** Longer plain text for Ask SO-TIER's records. */
const plain = (...values: unknown[]) => blurb(values.filter(Boolean).join(' '), 700)

const phraseList = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((v) => String(v ?? '').trim()).filter(Boolean) : []

const completionsOf = (title: unknown, list: string[]) =>
  [title, ...list].map((v) => String(v ?? '').trim()).filter(Boolean)

const isExternal = (url: string) => /^https?:\/\//i.test(url)

const formatDate = (value: unknown) => {
  const d = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const PUBLISHED = { status: { _eq: 'published' } }

const countyNames = (rows: unknown, key: string): string => {
  if (!Array.isArray(rows)) return ''
  return rows
    .map((r) => (r as Row)?.[key]?.county)
    .filter(Boolean)
    .join(', ')
}

const READS = {
  journeys: () =>
    readServer('journeys', {
      fields: ['id', 'question', 'description', 'search_phrases', 'destination', 'sort'],
      filter: PUBLISHED,
      sort: ['sort'],
      limit: -1,
    }).then((rows) => rows ?? []),
  projects: () =>
    readPublic('projects', {
      fields: [
        'id',
        'name',
        'description',
        'category',
        'sponsor',
        'investor',
        'year_awarded',
        'total_amount_awarded',
        'counties.counties_id.county',
      ],
      filter: { status: { _neq: 'archived' } },
      limit: -1,
    }),
  opportunities: () =>
    readPublic('development_opportunities', {
      fields: ['id', 'title', 'url', 'type', 'description', 'city', 'sponsor', 'counties.counties_id.county'],
      filter: PUBLISHED,
      limit: -1,
    }),
  events: () =>
    readPublic('events', {
      fields: ['id', 'title', 'description', 'date', 'category', 'county.county'],
      filter: { ...PUBLISHED, date: { _gte: today() } },
      sort: ['date'],
      limit: 300,
    }),
  news: () =>
    readPublic('news', {
      fields: ['id', 'title', 'article', 'link', 'date_published'],
      filter: PUBLISHED,
      sort: ['-date_published'],
      limit: 500,
    }),
  industries: () =>
    readPublic('industries', { fields: ['id', 'name', 'short_name', 'description'], filter: PUBLISHED, limit: -1 }),
  assets: () =>
    readPublic('assets', { fields: ['id', 'name', 'category', 'city', 'county.county'], filter: PUBLISHED, limit: -1 }),
  podcasts: () =>
    readServer('podcast_episodes', {
      fields: ['id', 'title', 'slug', 'summary', 'search_phrases', 'published_on', 'show.title'],
      filter: PUBLISHED,
      limit: -1,
    }).then((rows) => rows ?? []),
}

type Reads = keyof typeof READS

export function entriesFrom(
  rows: Record<Reads, Row[]>,
  data: Awaited<ReturnType<typeof getServiceData>>,
): SearchEntry[] {
  const entries: SearchEntry[] = []
  const serviceName = new Map(data.services.map((s) => [s.id, s.name]))
  const partnersByService = new Map<string, string[]>()
  for (const p of data.partners) {
    for (const id of p.serviceIds) partnersByService.set(id, [...(partnersByService.get(id) ?? []), p.partner])
  }

  for (const s of data.services) {
    const defaults = SERVICE_DEFAULTS[s.name.toLowerCase()]
    const need = s.need ?? defaults?.need
    const phrases = [...s.phrases, ...(defaults?.phrases ?? [])]
    const partners = partnersByService.get(s.id) ?? []
    entries.push({
      kind: 'service',
      title: s.name,
      url: `/partners?need=${s.slug}`,
      need,
      summary:
        blurb(s.description) ??
        (partners.length ? `${partners.length} partner${partners.length === 1 ? '' : 's'} offer this.` : undefined),
      phrases,
      context: plain(
        s.description,
        partners.length ? `Partners offering it: ${partners.slice(0, 10).join(', ')}.` : '',
      ),
      completions: completionsOf(s.name, [...(need ? [need] : []), ...phrases]),
      about: [s.name, need, ...phrases].filter(Boolean).join(' '),
      haystacks: [
        { text: norm(need), weight: W.need },
        { text: norm(phrases.join(' ')), weight: W.phrases },
        { text: norm(s.name), weight: W.title },
        { text: norm(s.description), weight: W.body },
      ],
    })
  }

  for (const p of data.partners) {
    const services = p.serviceIds.map((id) => serviceName.get(id)).filter(Boolean) as string[]
    const parent = services.join(', ')
    entries.push({
      kind: 'partner',
      title: p.partner,
      url: p.slug ? `/partners/${p.slug}` : '/partners',
      summary: blurb(p.description) ?? (p.category.join(', ') || undefined),
      parent: parent || undefined,
      phrases: p.search_phrases,
      context: plain(
        p.description,
        parent ? `Services: ${parent}.` : '',
        p.city ? `Based in ${p.city}.` : '',
        p.category.length ? `Type: ${p.category.join(', ')}.` : '',
      ),
      completions: completionsOf(p.partner, p.search_phrases),
      about: [p.partner, ...p.search_phrases, parent].filter(Boolean).join(' '),
      haystacks: [
        { text: norm(p.search_phrases.join(' ')), weight: W.phrases },
        { text: norm(p.partner), weight: W.title },
        { text: norm(`${parent} ${p.category.join(' ')} ${p.city ?? ''}`), weight: W.parent },
        { text: norm(p.description), weight: W.body },
      ],
    })
  }

  for (const j of rows.journeys) {
    if (!j.question || !j.destination) continue
    const phrases = phraseList(j.search_phrases)
    entries.push({
      kind: 'journey',
      title: j.question,
      url: j.destination,
      external: isExternal(j.destination) || undefined,
      need: undefined,
      summary: blurb(j.description),
      phrases,
      context: plain(j.description),
      completions: completionsOf(j.question, phrases),
      about: [j.question, ...phrases].join(' '),
      haystacks: [
        { text: norm(phrases.join(' ')), weight: W.phrases },
        { text: norm(j.question), weight: W.need },
        { text: norm(j.description), weight: W.body },
      ],
    })
  }

  for (const p of rows.projects) {
    if (!p.name) continue
    const counties = countyNames(p.counties, 'counties_id')
    entries.push({
      kind: 'project',
      title: p.name,
      url: '/public-investments',
      summary:
        [p.total_amount_awarded ? `${p.total_amount_awarded} awarded` : '', p.year_awarded, blurb(p.description, 110)]
          .filter(Boolean)
          .join(' · ') || undefined,
      parent: counties || undefined,
      context: plain(
        p.total_amount_awarded ? `Amount awarded: ${p.total_amount_awarded}.` : '',
        p.year_awarded ? `Year: ${p.year_awarded}.` : '',
        p.investor ? `Investor: ${p.investor}.` : '',
        p.sponsor ? `Sponsor: ${p.sponsor}.` : '',
        counties ? `Counties: ${counties}.` : '',
        p.description,
      ),
      haystacks: [
        { text: norm(p.name), weight: W.title },
        { text: norm(`${p.category ?? ''} ${counties} ${p.sponsor ?? ''} ${p.investor ?? ''}`), weight: W.parent },
        { text: norm(p.description), weight: W.body },
      ],
    })
  }

  for (const o of rows.opportunities) {
    if (!o.title || !o.url) continue
    const counties = countyNames(o.counties, 'counties_id')
    entries.push({
      kind: 'opportunity',
      title: o.title,
      url: `/development-opportunities/${o.url}`,
      summary: [o.type, blurb(o.description, 120)].filter(Boolean).join(' · ') || undefined,
      parent: counties || undefined,
      context: plain(o.type ? `Type: ${o.type}.` : '', counties ? `Counties: ${counties}.` : '', o.description),
      haystacks: [
        { text: norm(o.title), weight: W.title },
        { text: norm(`${o.type ?? ''} ${counties} ${o.city ?? ''} ${o.sponsor ?? ''}`), weight: W.parent },
        { text: norm(o.description), weight: W.body },
      ],
    })
  }

  for (const e of rows.events) {
    if (!e.title) continue
    const when = e.date ? formatDate(e.date) : ''
    const county = e.county?.county ?? ''
    entries.push({
      kind: 'event',
      title: e.title,
      url: '/events',
      summary: [when, blurb(e.description, 110)].filter(Boolean).join(' · ') || undefined,
      parent: county || undefined,
      context: plain(when ? `Date: ${when}.` : '', county ? `County: ${county}.` : '', e.description),
      haystacks: [
        { text: norm(e.title), weight: W.title },
        { text: norm(`${county} ${e.category ?? ''}`), weight: W.parent },
        { text: norm(e.description), weight: W.body },
      ],
    })
  }

  for (const n of rows.news) {
    if (!n.title) continue
    const external = typeof n.link === 'string' && isExternal(n.link)
    entries.push({
      kind: 'news',
      title: n.title,
      url: external ? n.link : '/news-stories',
      external: external || undefined,
      summary:
        [n.date_published ? formatDate(n.date_published) : '', blurb(n.article, 110)].filter(Boolean).join(' · ') ||
        undefined,
      context: plain(n.date_published ? `Published ${formatDate(n.date_published)}.` : '', n.article),
      haystacks: [
        { text: norm(n.title), weight: W.title },
        // The body is searched but only its first part is kept, so the index stays small.
        { text: norm(blurb(n.article, 600)), weight: W.body },
      ],
    })
  }

  for (const i of rows.industries) {
    if (!i.name) continue
    entries.push({
      kind: 'industry',
      title: i.name,
      url: '/industries',
      summary: blurb(i.description),
      context: plain(i.description),
      haystacks: [
        { text: norm(`${i.name} ${i.short_name ?? ''}`), weight: W.title },
        { text: norm(i.description), weight: W.body },
      ],
    })
  }

  for (const p of rows.podcasts) {
    if (!p.title) continue
    const phrases = phraseList(p.search_phrases)
    entries.push({
      kind: 'podcast',
      title: p.title,
      url: p.slug ? `/rebuilding-so-tier/podcast/${p.slug}` : '/rebuilding-so-tier/podcast',
      summary: blurb(p.summary),
      parent: p.show?.title ?? undefined,
      phrases,
      context: plain(p.summary),
      completions: completionsOf(p.title, phrases),
      haystacks: [
        { text: norm(phrases.join(' ')), weight: W.phrases },
        { text: norm(p.title), weight: W.title },
        { text: norm(p.show?.title), weight: W.parent },
        { text: norm(p.summary), weight: W.body },
      ],
    })
  }

  for (const page of STATIC_PAGES) {
    entries.push({
      kind: 'page',
      title: page.title,
      url: page.url,
      need: page.need,
      summary: page.summary,
      phrases: page.phrases,
      context: page.summary,
      completions: completionsOf(page.title, page.phrases),
      about: [page.title, page.need, ...page.phrases].join(' '),
      haystacks: [
        { text: norm(page.need), weight: W.need },
        { text: norm(page.phrases.join(' ')), weight: W.phrases },
        { text: norm(page.title), weight: W.title },
        { text: norm(page.summary), weight: W.body },
      ],
    })
  }

  // 937 assets: name, category and county only, so the index stays small.
  for (const a of rows.assets) {
    if (!a.name) continue
    const county = a.county?.county ?? ''
    entries.push({
      kind: 'asset',
      title: a.name,
      url: '/discover-southern-tier',
      summary: [a.category, county].filter(Boolean).join(' · ') || undefined,
      parent: county || undefined,
      haystacks: [
        { text: norm(a.name), weight: W.title },
        { text: norm(`${a.category ?? ''} ${county} ${a.city ?? ''}`), weight: W.parent },
      ],
    })
  }

  return entries
}

async function build(): Promise<SearchEntry[]> {
  const names = Object.keys(READS) as Reads[]
  const [data, ...settled] = await Promise.all([
    getServiceData().catch((error) => {
      console.warn('[search] could not read services and partners', error?.message ?? error)
      return { services: [], partners: [] }
    }),
    ...names.map((name) =>
      READS[name]().then(
        (value) => ({ value }),
        (reason) => ({ reason }),
      ),
    ),
  ])
  const failed = names.filter((_, i) => 'reason' in settled[i]!)
  // While a previous index is held, a partial build is refused and the stale one is served.
  if (failed.length && cache) throw new Error(`Search index: could not read ${failed.join(', ')}`)
  if (failed.length) console.warn(`[search] building without ${failed.join(', ')}`)
  const rows = Object.fromEntries(
    names.map((name, i) => {
      const result = settled[i]!
      return [name, 'value' in result ? result.value : []]
    }),
  ) as Record<Reads, Row[]>
  return entriesFrom(rows, data)
}

export async function getSearchIndex(): Promise<SearchEntry[]> {
  if (cache && Date.now() - cache.at < INDEX_TTL) return cache.entries
  // Concurrent misses share one build.
  inflight ??= build()
    .then((entries) => {
      cache = { at: Date.now(), entries }
      return entries
    })
    .finally(() => {
      inflight = null
    })
  try {
    return await inflight
  } catch (error) {
    // Serve the stale index rather than an error when Directus is down.
    if (cache) return cache.entries
    throw error
  }
}
