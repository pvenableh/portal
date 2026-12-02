/**
 * True once the page has scrolled past a small threshold, so the header can shrink. Has a gap between the two
 * thresholds (hysteresis) so it does not flicker at the boundary.
 */
export function useCompactHeader(enter = 32, leave = 8) {
  const compact = ref(false)
  if (import.meta.client) {
    const { y } = useWindowScroll()
    watch(
      y,
      (value) => {
        if (!compact.value && value > enter) compact.value = true
        else if (compact.value && value < leave) compact.value = false
      },
      { immediate: true },
    )
  }
  return compact
}
