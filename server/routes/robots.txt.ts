// robots.txt: everything public is open; the workspace, the sign-in pages, the API and the hidden styleguide are not.
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600, s-maxage=3600')
  return [
    'User-agent: *',
    'Disallow: /manage',
    'Disallow: /styleguide',
    'Disallow: /login',
    'Disallow: /auth/',
    'Disallow: /api/',
    'Disallow: /codes',
    '',
    `Sitemap: ${siteUrl()}/sitemap.xml`,
    '',
  ].join('\n')
})
