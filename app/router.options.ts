import type { RouterConfig } from '@nuxt/schema'

// Back and forward restore where the visitor was; a #hash scrolls to its element below the sticky header; anything
// else starts at the top (a query-only change stays put). (The page-slide plugin pins the outgoing page, so the jump happens while it is covered.)
export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // A filter or tab that only changes the query string keeps the scroll position.
    if (to.path === from.path && !to.hash && !from.hash) return false
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0, behavior: 'instant' }
  },
}
