import { watchDebounced } from '@vueuse/core'
import { isAskable, type AskResponse, type AskSource } from '#shared/search'

type Answer = Extract<AskResponse, { enabled: true }>

/**
 * The optional "Ask SO-TIER" answer for a question-like query. Asks only after the visitor has stopped typing for a
 * moment, and stops asking altogether once the server says the feature is off (no key, or switched off in Directus), so
 * a site with Ask off makes one request per visit. Every failure leaves `answer` null: search never waits on this.
 */
export function useSearchAsk(query: Ref<string>) {
  const off = useState('portal-ask-off', () => false)
  const answer = ref<Answer | null>(null)
  const loading = ref(false)
  let ticket = 0

  watchDebounced(
    query,
    async (value) => {
      const mine = ++ticket
      const q = value.replace(/\s+/g, ' ').trim()
      answer.value = null
      loading.value = false
      if (off.value || !isAskable(q)) return
      loading.value = true
      try {
        const res = await $fetch<AskResponse>('/api/ask', { method: 'POST', body: { q } })
        if (mine !== ticket) return
        if (!res.enabled) off.value = true
        else if (res.answer) answer.value = res
      } catch {
        // Rate limited, offline or refused: the ordinary results are all there is.
      } finally {
        if (mine === ticket) loading.value = false
      }
    },
    { debounce: 800 },
  )

  // Typing again clears the old answer at once, so it never sits above results for a different question.
  watch(query, () => {
    if (answer.value) answer.value = null
  })

  return { answer, loading, off, sources: computed<AskSource[]>(() => answer.value?.sources ?? []) }
}
