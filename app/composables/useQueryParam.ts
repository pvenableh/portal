/**
 * A filter that lives in the address bar: `?county=Tioga`. The first value comes from the route, so it works on the
 * server too and a shared link renders filtered; later writes go straight to `history.replaceState`.
 *
 *   const county = useQueryParam('county')          // '' when absent
 *   const view = useQueryParam('view', 'map')       // the default is never written to the URL
 *   county.value = 'Tioga'                          // ?county=Tioga      county.value = '' removes it
 *
 * Why not `router.replace`? Writing the URL ourselves keeps the scroll, adds no back-button stops and does not start a
 * page slide or the router's scroll handling. (Inside /manage, AppSegmented and the filters bring the content they
 * changed back into view themselves when the window is past it: useInPageReveal.) A real navigation that changes the query (a link
 * to `?category=Golf`, or a click on the nav item for this page) still arrives through the router and is picked up here.
 */
export function useQueryParam(key: string, fallback = '') {
  const route = useRoute()
  const read = () => {
    const value = route.query[key]
    return (Array.isArray(value) ? value[0] : value) || fallback
  }
  const state = ref(read())
  watch(
    () => route.query[key],
    () => (state.value = read()),
  )

  return computed<string>({
    get: () => state.value,
    set(value) {
      state.value = value || fallback
      if (!import.meta.client) return
      const url = new URL(window.location.href)
      if (!value || value === fallback) url.searchParams.delete(key)
      else url.searchParams.set(key, value)
      window.history.replaceState(window.history.state, '', url)
    },
  })
}
