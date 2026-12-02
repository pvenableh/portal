import type { Page } from '#shared/directus/schema'

// The heading block at the top of each page (title word, caption, background image), keyed by the page's route name.
export default defineCachedEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  const [page] = await readCollection<Page>('pages', {
    fields: ['title_word', 'caption', 'background_image'],
    filter: { url: { _eq: slug } },
    limit: 1,
  })
  return page ?? null
}, readCache)
