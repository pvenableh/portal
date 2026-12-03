import { START_LOCATION } from 'vue-router'

/**
 * Pages slide like a native app's navigation stack (`.slide-*` in assets/css/transitions.css). Going forward the new
 * page slides in from the right over the old one; going back the old page slides off to the right and uncovers the one
 * underneath. Visitors who ask for reduced motion keep the plain cross-fade.
 *
 * Which way: the browser's back and forward (buttons or swipe) go back and forward. A link between sections follows the
 * navigation's order (navRank, the order in shared/utils/navigation.ts), so Discover to Events slides forward and Events to Discover
 * back. Inside /manage the workspace entries' order counts instead (manageRank, MANAGE_NAV), so Overview to Review
 * slides forward and Review to Submit back. Within a section, a link up to a parent (an article to
 * /regional-news) goes back and anything else, such as into a detail page, forward.
 *
 * The two pages overlap while they slide, so the old page is pinned where the visitor was looking and the window jumps
 * straight to where the new page should be: the top, or the saved spot when going back. The router's own scroll (after
 * the transition) then lands on the same place, or on a #hash when there is one. Vue Router keeps its saved spots to
 * itself, so this records its own, by history entry.
 */
type Direction = 'forward' | 'back'

export default defineNuxtPlugin(() => {
  const router = useRouter()

  // The browser's back and forward buttons (and the swipe gestures) arrive as popstate, which knows its direction. The
  // router's guards run after these listeners, so the direction is ready for the guard below.
  let popDirection: Direction | null = null
  router.options.history.listen((_to, _from, info) => {
    popDirection = info.direction === 'back' ? 'back' : info.direction === 'forward' ? 'forward' : null
  })

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const transition = () => (reducedMotion.matches ? FADE : SLIDE)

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
    landing = popped ? (scrolled.get(entry()) ?? 0) : 0

    const direction: Direction = popped ?? linkDirection(to.path, from.path)
    document.documentElement.dataset.pageNav = direction
  })
})

/** Where the window goes as the next page slides in. */
let landing = 0

const SLIDE = { name: 'slide', mode: 'default', onBeforeLeave: pinLeavingPage } as const
const FADE = { name: 'page', mode: 'out-in' } as const

function linkDirection(to: string, from: string): Direction {
  const rank = isWorkspacePath(to) && isWorkspacePath(from) ? manageRank : navRank
  const [next, now] = [rank(to), rank(from)]
  if (next !== null && now !== null && next !== now) return next > now ? 'forward' : 'back'
  return isAncestor(to, from) ? 'back' : 'forward'
}

/** `/regional-news` is above `/regional-news/some-article`; the home page is above everything. */
function isAncestor(path: string, of: string) {
  const parent = path.replace(/\/$/, '')
  return parent === '' || of.startsWith(`${parent}/`)
}

/**
 * Takes the old page out of the flow, so the new one sits at the top of the container, and keeps it where it was on
 * screen while the window moves to the new page's scroll spot (`landing`): where the visitor left it, going back or
 * forward through history, or the top.
 */
function pinLeavingPage(el: Element) {
  if (!(el instanceof HTMLElement)) return
  const from = window.scrollY
  const to = landing

  const { offsetTop, offsetLeft, offsetWidth } = el
  Object.assign(el.style, {
    position: 'absolute',
    top: `${offsetTop + to - from}px`,
    left: `${offsetLeft}px`,
    width: `${offsetWidth}px`,
  })
  // After the new page is in (the same update), before the next paint. `instant`: the site scrolls smoothly otherwise.
  requestAnimationFrame(() => window.scrollTo({ top: to, left: 0, behavior: 'instant' }))
}
