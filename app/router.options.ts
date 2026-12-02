import type { RouterConfig } from '@nuxt/schema'

// Back and forward restore where the visitor was; a #hash scrolls to its element below the sticky header; anything
// else starts at the top. (The page-slide plugin pins the outgoing page, so the jump happens while it is covered.)
export default <RouterConfig>{
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0, behavior: 'instant' }
  },
}
