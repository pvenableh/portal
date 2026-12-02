import type { DevelopmentOpportunity } from '#shared/directus/rows'
import type { PartnerListItem } from '#shared/home'
import { visibleNav } from '#shared/utils/navigation'

// sitemap.xml: the public pages in the navigation (a section switched off by a feature flag is left out), /search, and
// the detail pages of partners and development opportunities. Never /manage, the auth pages or /styleguide.
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default defineEventHandler(async (event) => {
  const base = siteUrl()
  const flags = useRuntimeConfig().public.features as Record<string, boolean>
  const paths = new Set<string>([...visibleNav(flags).map((i) => i.to), '/search'])
  if (flags.rebuilding) paths.add('/rebuilding-so-tier/podcast')

  // A failed read leaves those pages out rather than failing the whole sitemap.
  const [partners, opportunities] = await Promise.all([
    $fetch<PartnerListItem[]>('/api/partners').catch(() => []),
    $fetch<DevelopmentOpportunity[]>('/api/opportunities').catch(() => []),
  ])
  for (const p of partners) if (p.slug) paths.add(`/partners/${p.slug}`)
  for (const o of opportunities) if (o.url) paths.add(`/development-opportunities/${o.url}`)

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400')
  const urls = [...paths].map((path) => `  <url><loc>${escapeXml(base + (path === '/' ? '' : path))}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
})
