import { refDebounced } from '@vueuse/core'
import { SEARCH_MIN_LENGTH, type SearchResponse } from '#shared/search'

const EMPTY: SearchResponse = { query: '', results: [], groups: [], suggestions: [] }

/**
 * Searches as the visitor types: waits for a short pause, asks /api/search, and reports a query that found nothing once
 * it has stood for a moment (useSearchMiss). `query` is the raw text of the field.
 */
export function useSearch(query: Ref<string>) {
  const trimmed = computed(() => query.value.replace(/\s+/g, ' ').trim())
  const settled = refDebounced(trimmed, 200)
  const searchable = computed(() => settled.value.length >= SEARCH_MIN_LENGTH)

  const { data, status, error } = useAsyncData(
    `search-${useId()}`,
    () =>
      searchable.value
        ? $fetch<SearchResponse>('/api/search', { query: { q: settled.value } })
        : Promise.resolve(EMPTY),
    { watch: [settled], default: () => EMPTY },
  )

  // Results for the text now settled, not for an earlier keystroke.
  const current = computed(() => (data.value?.query === settled.value ? data.value : EMPTY))
  const pending = computed(() => status.value === 'pending' || trimmed.value !== settled.value)
  const failed = computed(() => !!error.value && searchable.value)
  /** True once a settled, searchable query came back with nothing. */
  const empty = computed(
    () => searchable.value && !pending.value && !failed.value && current.value.results.length === 0,
  )

  const missed = refDebounced(
    computed(() => (empty.value ? settled.value : '')),
    1200,
  )
  watch(missed, (q) => {
    if (q && empty.value) reportSearchMiss(q)
  })

  return { trimmed, searchable, results: current, pending, failed, empty }
}
