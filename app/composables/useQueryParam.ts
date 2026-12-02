/**
 * A filter that lives in the address bar: `?county=Tioga`. Reading works on the server too, so a shared link renders
 * filtered; writing replaces the history entry (no new back-button stop, no page slide, no scroll jump).
 *
 *   const county = useQueryParam('county')          // '' when absent
 *   const view = useQueryParam('view', 'map')       // the default is never written to the URL
 *   county.value = 'Tioga'                          // ?county=Tioga      county.value = '' removes it
 */
export function useQueryParam(key: string, fallback = '') {
  const route = useRoute()
  const router = useRouter()
  return computed<string>({
    get() {
      const value = route.query[key]
      return (Array.isArray(value) ? value[0] : value) || fallback
    },
    set(value) {
      const query = { ...route.query }
      if (!value || value === fallback) delete query[key]
      else query[key] = value
      router.replace({ query })
    },
  })
}

/** Clears every listed filter in one navigation. */
export function useClearQuery(keys: string[]) {
  const route = useRoute()
  const router = useRouter()
  return () => {
    const query = { ...route.query }
    for (const key of keys) delete query[key]
    router.replace({ query })
  }
}
