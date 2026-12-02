import type { ComponentPublicInstance, CSSProperties, Ref } from 'vue'

/**
 * Measures where the "selected" pill sits in a row of items (segmented control, tab bar). The pill is transform-only so
 * it slides on the compositor. A ResizeObserver keeps it right through font loading and resizes.
 */
export function useSlidingThumb(activeIndex: Ref<number>, watchSource?: () => unknown) {
  const trackEl = ref<HTMLElement | null>(null)
  const itemEls = ref<(HTMLElement | null)[]>([])
  const offset = ref(0)
  const width = ref(0)
  const measured = ref(false)

  function setItemRef(index: number) {
    return (el: Element | ComponentPublicInstance | null) => {
      const node = el && '$el' in el ? (el as ComponentPublicInstance).$el : el
      itemEls.value[index] = node instanceof HTMLElement ? node : null
    }
  }

  function measure() {
    const el = itemEls.value[activeIndex.value]
    if (!el || !trackEl.value) {
      measured.value = false
      return
    }
    offset.value = el.offsetLeft
    width.value = el.offsetWidth
    measured.value = true
  }

  const thumbStyle = computed<CSSProperties>(() => ({
    transform: `translate3d(${offset.value}px, 0, 0)`,
    width: `${width.value}px`,
    opacity: measured.value ? 1 : 0,
  }))

  let ro: ResizeObserver | null = null
  onMounted(async () => {
    await nextTick()
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure)
      if (trackEl.value) ro.observe(trackEl.value)
      for (const el of itemEls.value) if (el) ro.observe(el)
    }
    document.fonts?.ready.then(measure).catch(() => {})
  })
  onUnmounted(() => ro?.disconnect())
  watch(activeIndex, async () => {
    await nextTick()
    measure()
  })
  if (watchSource) {
    watch(watchSource, async () => {
      await nextTick()
      measure()
    })
  }

  return { trackEl, setItemRef, thumbStyle, measure, measured }
}
