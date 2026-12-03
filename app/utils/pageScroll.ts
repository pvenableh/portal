/**
 * Where the window goes inside the /manage frame: the top of a new page, and the start of the content an in-page tab or
 * filter has just changed. The frame's chrome is the fixed header plus, below lg, ManageNav's sticky strip
 * (`data-page-chrome`), which sits in the flow above the content column and sticks under the header once the window has
 * scrolled a little (32px on a phone).
 *
 * "The top" of a /manage page is therefore not scroll 0 but the spot where that strip has just stuck: the new page's
 * title sits right under the strip, the strip stays where it was (stuck) instead of dropping back into the flow, and the
 * header stays compact. From lg there is no strip (the rail is stuck from 0), so it is 0 there. Someone who is above
 * that spot already stays where they are, so nothing moves at all.
 */

/** The scroll at which the frame's sticky chrome (the strip) has just stuck; 0 when there is none on screen. */
export function chromeStuckOffset(): number {
  let offset = 0
  for (const el of document.querySelectorAll<HTMLElement>('[data-page-chrome]')) {
    if (!el.getClientRects().length) continue
    const style = getComputedStyle(el)
    if (style.position !== 'sticky') continue
    const stuckAt = Number.parseFloat(style.top) || 0
    // Its place in the flow, as if it did not stick (offsetTop ignores the strip's slide-away transform). Read and put
    // back in the same task, so it is never painted unstuck.
    el.style.position = 'static'
    let natural = 0
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null)
      natural += node.offsetTop
    el.style.removeProperty('position')
    offset = Math.max(offset, natural - stuckAt)
  }
  return Math.max(0, Math.round(offset))
}

/** The top of a new page in the frame, from where the window is now: the strip's stuck spot, or here if above it. */
export function frameTop(from = window.scrollY): number {
  return Math.min(from, chromeStuckOffset())
}

/**
 * The bottom of the chrome at the top of the window once it has settled: the fixed header as it is now, and sticky
 * chrome at its stuck place (the strip may be sliding away or back; it comes back as the window scrolls up).
 */
export function topChromeBottom(): number {
  let bottom = 0
  for (const el of document.querySelectorAll<HTMLElement>('header.fixed, [data-page-chrome]')) {
    if (!el.getClientRects().length) continue
    const style = getComputedStyle(el)
    const b =
      style.position === 'sticky'
        ? (Number.parseFloat(style.top) || 0) + el.offsetHeight
        : el.getBoundingClientRect().bottom
    if (b <= window.innerHeight / 2) bottom = Math.max(bottom, b)
  }
  return bottom
}

/** Space left between the chrome and a control brought into view. */
const GAP = 12

/**
 * After an in-page tab or filter (`control`) changed what `page` shows: if the window is past the start of that content,
 * bring it back into view under the chrome. A control near the top of the page (within half the window below the
 * chrome) brings the page's top, as a new page would land; one further down brings itself, with the content under it.
 * Someone above that spot is not moved. Smooth, or instant under reduced motion.
 */
export function revealInPage(control: HTMLElement, page: HTMLElement) {
  const y = window.scrollY
  const chrome = topChromeBottom()
  const pageTop = page.getBoundingClientRect().top + y
  const controlTop = control.getBoundingClientRect().top + y
  const nearTop = controlTop - pageTop < (window.innerHeight - chrome) / 2
  const target = Math.max(0, Math.round(nearTop ? chromeStuckOffset() : controlTop - chrome - GAP))
  if (y <= target + 1) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) window.scrollTo(0, target)
  else window.scrollTo({ top: target, left: 0, behavior: 'smooth' })
}
