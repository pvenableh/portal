import { START_LOCATION } from 'vue-router'
import {
  PAGE_FADE,
  PAGE_SLIDE,
  pageLinkDirection,
  setPageDirection,
  setPageLanding,
  type PageDirection,
} from '~/utils/pageSlide'

/**
 * Pages slide like a native app's navigation stack (`.slide-*` in assets/css/transitions.css). Going forward the new
 * page slides in from the right over the old one; going back the old page slides off to the right and uncovers the one
 * underneath. Visitors who ask for reduced motion keep the plain cross-fade. The transitions are in utils/pageSlide.ts.
 *
 * What moves: the whole page, except between two /manage pages, where only the content column moves and the manage
 * navigation (the rail, the strip) stays still. Each <NuxtPage> animates only when its own page changes, so the one
 * transition set here covers both: app.vue's <NuxtPage> for the site, the nested one in pages/manage.vue for /manage.
 * In that column the two pages push each other side by side instead (the old one leaves the screen entirely; the column
 * is narrower than the window, so a parallax would leave it showing in the gutters).
 *
 * Which way: the browser's back and forward (buttons or swipe) go back and forward. A link between sections follows the
 * navigation's order (navRank, the order in shared/utils/navigation.ts), so Discover to Events slides forward and Events to Discover
 * back. Inside /manage the workspace entries' order counts instead (manageRank, MANAGE_NAV), so Overview to Review
 * slides forward and Review to Submit back. Within a section, a link up to a parent (an article to
 * /regional-news) goes back and anything else, such as into a detail page, forward.
 *
 * The two pages overlap while they slide, so the old page is pinned where the visitor was looking and the window jumps
 * straight to where the new page should be: the top, or the saved spot when going back. For a whole page the router's
 * own scroll then lands on the same place, or on a #hash when there is one. Between two /manage pages the router does
 * not scroll at all (router.options.ts): the transition is the only thing that moves the window, and "the top" there is
 * where the sticky strip has just stuck (utils/pageScroll.ts). Vue Router keeps its saved spots to itself, so this
 * records its own, by history entry.
 */
export default defineNuxtPlugin(() => {
  const router = useRouter()

  // The browser's back and forward buttons (and the swipe gestures) arrive as popstate, which knows its direction. The
  // router's guards run after these listeners, so the direction is ready for the guard below.
  let popDirection: PageDirection | null = null
  router.options.history.listen((_to, _from, info) => {
    popDirection = info.direction === 'back' ? 'back' : info.direction === 'forward' ? 'forward' : null
  })

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const transition = () => (reducedMotion.matches ? PAGE_FADE : PAGE_SLIDE)

  // A page leaves with the transition it was shown with, not the next page's, so every page carries the same one and the
  // direction lives on <html> for the CSS. That includes the page the visitor landed on.
  router.currentRoute.value.meta.pageTransition = transition()

  // Where the visitor was on each history entry (Vue Router numbers them in history.state.position).
  const scrolled = new Map<number, number>()
  const entry = () => (window.history.state?.position as number | undefined) ?? 0
  let current = entry()
  router.afterEach(() => (current = entry()))

  router.beforeEach((to, from) => {
    const popped = popDirection
    popDirection = null
    to.meta.pageTransition = transition()
    if (from === START_LOCATION || to.path === from.path) return

    // On popstate history.state is already the entry being returned to; on a push it is still the one being left.
    scrolled.set(current, window.scrollY)
    setPageLanding(popped ? (scrolled.get(entry()) ?? 0) : null)
    setPageDirection(popped ?? pageLinkDirection(to.path, from.path))
  })
})
