<script setup lang="ts">
import type { AskSource, SearchResult } from '#shared/search'

// The whole search experience, used by the dialog and the /search page: the field, example questions while it is empty,
// the optional answer, grouped results, and the "nothing found" and "unavailable" states. Keyboard: ArrowDown from the
// field moves into the results, Arrow keys move between them, ArrowUp from the first goes back to the field.
const query = defineModel<string>({ required: true })
defineProps<{ autofocus?: boolean }>()
const emit = defineEmits<{ choose: [target: { url: string }] }>()

const { trimmed, searchable, results, pending, failed, empty } = useSearch(query)
const { answer, loading: asking } = useSearchAsk(query)

const root = ref<HTMLElement | null>(null)
const field = ref<{ focus: () => void } | null>(null)

const items = () => Array.from(root.value?.querySelectorAll<HTMLElement>('[data-search-result]') ?? [])

function focusFirst() {
  items()[0]?.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  // The field handles its own ArrowDown (it asks us to focus the first result); don't move on a second time.
  if ((event.target as HTMLElement).closest('[role=search]')) return
  const list = items()
  const at = list.indexOf(document.activeElement as HTMLElement)
  if (at < 0) return
  event.preventDefault()
  if (event.key === 'ArrowDown') list[Math.min(at + 1, list.length - 1)]?.focus()
  else if (at === 0) field.value?.focus()
  else list[at - 1]?.focus()
}

const status = computed(() => {
  if (!searchable.value || pending.value) return ''
  if (failed.value) return 'Search is unavailable right now.'
  const n = results.value.results.length
  return n ? `${n} result${n === 1 ? '' : 's'}` : 'No results'
})

function choose(target: SearchResult | AskSource) {
  emit('choose', target)
}

function pick(text: string) {
  query.value = text
  field.value?.focus()
}
</script>

<template>
  <div ref="root" class="space-y-4" @keydown="onKeydown">
    <SearchField ref="field" v-model="query" :autofocus="autofocus" @down="focusFirst" @submit="focusFirst" />

    <p class="sr-only" role="status" aria-live="polite">{{ status }}</p>

    <SearchPrompts v-if="!searchable" @choose="pick" />

    <template v-else>
      <SearchAnswer
        :answer="answer?.answer ?? ''"
        :covered="answer?.covered ?? false"
        :sources="answer?.sources ?? []"
        :loading="asking && !answer"
        @choose="choose"
      />

      <SearchResultList v-if="results.groups.length" :groups="results.groups" @choose="choose" />

      <SearchEmpty v-else-if="empty" :query="trimmed" />

      <p v-else-if="failed" class="px-3 py-6 text-brand-grey-dark">
        Search is unavailable right now. You can still browse the
        <NuxtLink to="/partners" class="font-bold text-brand-navy underline">partners</NuxtLink>
        .
      </p>

      <p v-else-if="pending" class="px-3 py-6 text-sm text-brand-grey" aria-hidden="true">Searching…</p>
    </template>
  </div>
</template>
