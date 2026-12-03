import type { RouterConfig } from '@nuxt/schema'
import type { RouteLocationNormalized } from 'vue-router'

/**
 * Between two pages of a frame (a parent page with `definePageMeta({ pageFrame: true })` whose nested <NuxtPage> sits in
 * a `data-page-frame` column: /manage, and the /styleguide-frame lab). Only the column changes, and its transition moves
 * the window itself (utils/pageSlide.ts): to the saved spot going back or forward, otherwise to the new page's top under
 * the chrome, once the old page is pinned or has faded out. Scrolling here as well would move the old page while it is
 * still on show (the router scrolls as soon as the navigation is confirmed, before a page that loads data is ready).
 */
function sameFrame(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  const parent = to.matched[0]
  return !!parent?.meta.pageFrame && parent === from.matched[0] && to.matched.length > 1 && from.matched.length > 1
}

// Back and forward restore where the visitor was; a #hash scrolls to its element below the sticky header; anything
// else starts at the top (a query-only change stays put). (The page-slide plugin pins the outgoing page, so the jump
// happens while it is covered.) In /manage an in-page tab or filter brings its content into view itself (ManagePage).
export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    const frame = sameFrame(to, from)
    if (savedPosition) return frame ? false : savedPosition
    if (frame && !to.hash) return false
    // A filter or tab that only changes the query string keeps the scroll position.
    if (to.path === from.path && !to.hash && !from.hash) return false
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0, behavior: 'instant' }
  },
}
