/**
 * The page transitions themselves (`.slide-*` and `.page-*` in assets/css/transitions.css). plugins/page-slide.client.ts
 * puts one on every route (`meta.pageTransition`) and the direction on <html data-page-nav>; the styleguide's manage demo
 * uses them directly.
 *
 * They run at two levels. Every <NuxtPage> reads the same `meta.pageTransition`, but one only animates when its own page
 * changes (its key: the route record's path, with params filled in). So a link between two public pages, or into or out
 * of /manage, slides the whole page in app.vue's <NuxtPage>; a link between two /manage pages keeps the parent
 * (pages/manage.vue, key `/manage`) and slides only the nested <NuxtPage> in ManageFrame's content column, which carries
 * `data-page-frame`. In that column the two pages push each other, the old one all the way out of view (not the stack's
 * parallax), the slide is clipped to the column and to the chrome on screen, and the column keeps its height until the
 * old page has gone, so the sticky rail and strip and the footer stay where they are. ManageFrame is at least the
 * window's height, so a short or still-loading page never brings the footer up into view. Every pin and hold is undone
 * when a slide ends, is cancelled or is overtaken by the next navigation, so afterwards the column holds just the page on
 * show, in the flow, and takes its height (and the footer its place) from that page's content as it changes. In the
 * column the transition is also the only thing that moves the window (the router leaves frame navigations alone): to the
 * saved spot through history, otherwise to the new page's top under the chrome (utils/pageScroll.ts). Checked by
 * e2e/frame.spec.ts and e2e/frame-scroll.spec.ts on /styleguide-frame.
 */
import { isWorkspacePath, manageRank, navRank } from '#shared/utils/navigation'
import { frameTop } from '~/utils/pageScroll'

export type PageDirection = 'forward' | 'back'

/**
 * Where the window goes as the next page comes in: a saved spot (going back or forward through history), or `null` for
 * the top of the new page. That is 0 for a whole page, and in the /manage column the spot where the sticky strip has
 * just stuck (utils/pageScroll.ts `frameTop`), worked out when the pages swap, so the chrome does not move.
 */
let landing: number | null = null
export function setPageLanding(top: number | null) {
  landing = top
}

function landingFor(frame: HTMLElement | null, from: number) {
  return landing ?? (frame ? frameTop(from) : 0)
}

export function setPageDirection(direction: PageDirection) {
  document.documentElement.dataset.pageNav = direction
}

/**
 * The way a link goes (history has its own): by the navigation's order (navRank), or the workspace entries' order between
 * two /manage pages (manageRank); within a section up to a parent is back, anything else forward.
 */
export function pageLinkDirection(to: string, from: string): PageDirection {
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

/** Frames whose height is held, by the leaving element (it has left the DOM by onAfterLeave). */
const held = new WeakMap<Element, HTMLElement>()

function frameOf(el: Element): HTMLElement | null {
  const parent = el.parentElement
  return parent?.hasAttribute('data-page-frame') ? parent : null
}

/**
 * Keeps a nested frame at least `height` tall while its pages change. The browser's scroll anchoring is off meanwhile: it
 * would otherwise move the window on its own as soon as the old page is pinned (it follows an element in the old page),
 * before the window goes to the landing, and the leaving page would jump.
 */
function holdFrame(el: Element, height?: number) {
  const frame = frameOf(el)
  if (!frame) return
  held.set(el, frame)
  frame.style.minHeight = `${Math.max(0, height ?? frame.offsetHeight)}px`
  document.documentElement.style.overflowAnchor = 'none'
}

const ACTIVE = [
  ':scope > .slide-enter-active',
  ':scope > .slide-leave-active',
  ':scope > .page-enter-active',
  ':scope > .page-leave-active',
]

const PIN = ['position', 'top', 'left', 'width'] as const

/**
 * Puts a page back in the flow. A page's element is not always new when the page is shown again: Nuxt can insert the
 * same element that left earlier (a nested <NuxtPage> does, going back to a /manage page), so a pin left on it would
 * keep the visible page out of the flow, the column would collapse and the footer would sit over the page.
 */
function unpin(el: Element) {
  if (!(el instanceof HTMLElement) || el.style.position !== 'absolute') return
  for (const property of PIN) el.style.removeProperty(property)
}

/**
 * Lets the frame go back to its own height and stop clipping, once neither page is moving. Called when either page's
 * transition ends or is cancelled; a navigation that interrupts another cancels the page that was entering and pins it
 * as a leaving page, so the last of them to finish releases the frame.
 */
function settle(el: Element) {
  const frame = held.get(el) ?? frameOf(el)
  held.delete(el)
  if (!frame || frame.querySelector(ACTIVE.join(','))) return
  frame.style.removeProperty('min-height')
  frame.style.removeProperty('--frame-clip-top')
  frame.style.removeProperty('--frame-clip-bottom')
  delete frame.dataset.pageSliding
  document.documentElement.style.removeProperty('overflow-anchor')
  // Nothing is leaving any more, so whatever is still in the frame is the page on show: it belongs in the flow.
  for (const child of frame.children) unpin(child)
}

/** The leaving page is done (gone or cancelled): drop its pin, since its element may be shown again later. */
function leaveDone(el: Element) {
  unpin(el)
  settle(el)
}

/**
 * Clips a nested frame to the part of the window between the chrome at the top (the floating header, the manage strip)
 * and at the bottom (the phone toolbar), so the slide never passes under them. Sideways the CSS clips it to the column
 * from lg (the rail is beside it) and to the window below.
 */
function clipToChrome(frame: HTMLElement) {
  const rect = frame.getBoundingClientRect()
  const height = window.innerHeight
  let top = 0
  let bottom = Infinity
  for (const chrome of document.querySelectorAll('header.fixed, nav.fixed, [data-page-chrome]')) {
    const r = chrome.getBoundingClientRect()
    if (!r.width || !r.height) continue
    if (r.bottom <= height / 2) top = Math.max(top, r.bottom)
    else if (r.top >= height / 2) bottom = Math.min(bottom, r.top)
  }
  frame.style.setProperty('--frame-clip-top', `${Math.max(0, top - rect.top)}px`)
  if (bottom < Infinity) frame.style.setProperty('--frame-clip-bottom', `${Math.max(0, rect.bottom - bottom)}px`)
  frame.dataset.pageSliding = ''
}

/**
 * Takes the old page out of the flow, so the new one sits at the top of its container, and keeps it where it was on
 * screen while the window moves to the new page's scroll spot (`landing`). The container is #page-container for a whole
 * page and the content column for a /manage page; in the column it also holds the column's height and clips the slide.
 * In the column this is the only thing that moves the window (the router leaves frame navigations alone, see
 * router.options.ts), so it happens once, here, while the old page is pinned, never while it is still in the flow.
 */
function pinLeavingPage(el: Element) {
  if (!(el instanceof HTMLElement)) return
  const from = window.scrollY
  const frame = frameOf(el)
  const to = landingFor(frame, from)

  const { offsetTop, offsetLeft, offsetWidth, offsetHeight } = el
  const top = offsetTop + to - from
  if (frame) holdFrame(el, top + offsetHeight)
  Object.assign(el.style, {
    position: 'absolute',
    top: `${top}px`,
    left: `${offsetLeft}px`,
    width: `${offsetWidth}px`,
  })
  // After the new page is in (the same update), before the next paint. `instant`: the site scrolls smoothly otherwise.
  requestAnimationFrame(() => {
    window.scrollTo({ top: to, left: 0, behavior: 'instant' })
    if (frame) clipToChrome(frame)
  })
}

export const PAGE_SLIDE = {
  name: 'slide',
  mode: 'default',
  onBeforeEnter: unpin,
  onBeforeLeave: pinLeavingPage,
  onAfterLeave: leaveDone,
  onAfterEnter: settle,
  onLeaveCancelled: leaveDone,
  onEnterCancelled: settle,
} as const

/**
 * The cross-fade's new page is in the DOM (onEnter: onBeforeEnter runs before it is inserted); in a frame the window
 * goes to its landing now that the old page has gone (the router leaves frame navigations to the transition), before
 * the new page is painted.
 */
function fadeIn(el: Element) {
  const frame = frameOf(el)
  if (frame) window.scrollTo(0, landingFor(frame, window.scrollY))
}

/** Reduced motion: a cross-fade in place. In a frame, its height is held between the old page and the new one. */
export const PAGE_FADE = {
  name: 'page',
  mode: 'out-in',
  onBeforeEnter: unpin,
  onEnter: fadeIn,
  onBeforeLeave: (el: Element) => holdFrame(el),
  onAfterEnter: settle,
  onLeaveCancelled: leaveDone,
  onEnterCancelled: settle,
} as const
