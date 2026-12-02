// Drag from the left edge to go back, on phones. It routes through router.back(), so it plays the same slide as the
// browser's Back button. It deliberately does not run (1) in an installed PWA, where iOS already provides a native
// edge swipe that would pop two entries for one gesture, (2) under reduced motion, (3) on pages where the swipe started
// inside something that scrolls sideways, or (4) when there is no history to go back to.
const EDGE_PX = 24
const COMMIT_PX = 70
const COMMIT_VELOCITY = 0.45

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

function startedInHorizontalScroller(target: EventTarget | null): boolean {
  let el = target as HTMLElement | null
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflow = getComputedStyle(el).overflowX
      if (overflow === 'auto' || overflow === 'scroll') return true
    }
    el = el.parentElement
  }
  return false
}

export function useEdgeSwipeBack() {
  if (!import.meta.client) return
  const router = useRouter()
  let startX = 0
  let startY = 0
  let startTime = 0
  let tracking = false

  function onStart(e: TouchEvent) {
    const t = e.touches[0]
    if (e.touches.length !== 1 || !t || t.clientX > EDGE_PX || startedInHorizontalScroller(e.target)) return
    if ((window.history.state?.position ?? 0) < 1) return
    tracking = true
    startX = t.clientX
    startY = t.clientY
    startTime = e.timeStamp
  }
  function onMove(e: TouchEvent) {
    const t = e.touches[0]
    if (!tracking || !t) return
    const dx = t.clientX - startX
    if (Math.abs(t.clientY - startY) > Math.abs(dx)) {
      tracking = false
      return
    }
    if (dx > COMMIT_PX || dx / Math.max(1, e.timeStamp - startTime) > COMMIT_VELOCITY) {
      tracking = false
      useHaptic().detentSnap()
      router.back()
    }
  }
  const end = () => (tracking = false)

  onMounted(() => {
    if (isStandalone() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    window.addEventListener('touchcancel', end, { passive: true })
  })
  onUnmounted(() => {
    window.removeEventListener('touchstart', onStart)
    window.removeEventListener('touchmove', onMove)
    window.removeEventListener('touchend', end)
    window.removeEventListener('touchcancel', end)
  })
}
