<script setup lang="ts">
import { SEARCH_KIND_ICON, SEARCH_KIND_NAME, SEARCH_MAX_LENGTH, type SearchPrompt } from '#shared/search'

/**
 * HomeSearch: the home page's question field. Searches as you type through the same index as the header search, shows
 * the best few results right under the field, and sends Enter to the full results page (`/search?q=`).
 * Keyboard: ArrowDown moves into the results, ArrowUp from the first goes back, Escape clears.
 */
const query = ref('')
const { trimmed, searchable, results, pending, failed, empty } = useSearch(query)
const { data: prompts } = useFetch<SearchPrompt[]>('/api/search/prompts', { default: () => [], key: 'search-prompts' })

const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const top = computed(() => results.value.results.slice(0, 5))
const total = computed(() => results.value.results.length)
const listId = useId()

const status = computed(() => {
  if (!searchable.value || pending.value) return ''
  if (failed.value) return 'Search is unavailable right now.'
  return total.value ? `${total.value} result${total.value === 1 ? '' : 's'}` : 'No results'
})

const items = () => Array.from(root.value?.querySelectorAll<HTMLElement>('[data-home-result]') ?? [])

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && query.value) {
    event.preventDefault()
    query.value = ''
    input.value?.focus()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const list = items()
  const at = list.indexOf(document.activeElement as HTMLElement)
  if (event.target === input.value) {
    if (event.key === 'ArrowDown' && list.length) {
      event.preventDefault()
      list[0]!.focus()
    }
    return
  }
  if (at < 0) return
  event.preventDefault()
  if (event.key === 'ArrowDown') list[Math.min(at + 1, list.length - 1)]?.focus()
  else if (at === 0) input.value?.focus()
  else list[at - 1]?.focus()
}

function submit() {
  if (trimmed.value) navigateTo({ path: '/search', query: { q: trimmed.value } })
}

function pick(text: string) {
  query.value = text
  input.value?.focus()
}
</script>

<template>
  <div ref="root" class="w-full text-left" @keydown="onKey">
    <form role="search" class="relative" @submit.prevent="submit">
      <label for="home-search" class="sr-only">Ask a question or search so-tier.com</label>
      <Icon
        name="lucide:search"
        class="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-brand-grey"
        aria-hidden="true"
      />
      <input
        id="home-search"
        ref="input"
        v-model="query"
        type="search"
        inputmode="search"
        enterkeyhint="search"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :maxlength="SEARCH_MAX_LENGTH"
        placeholder="Try “help finding a site for my business”"
        class="h-14 w-full rounded-full bg-white pr-14 pl-14 text-base text-brand-navy shadow-lg ring-1 ring-black/10 outline-none placeholder:text-brand-grey focus:ring-4 focus:ring-brand-aqua/70 md:h-16 md:text-lg [&::-webkit-search-cancel-button]:appearance-none"
        :aria-controls="listId"
        :aria-expanded="searchable && top.length > 0"
      />
      <button
        v-if="query"
        type="button"
        class="ios-press absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full text-brand-grey hover:text-brand-navy focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label="Clear search"
        @click="((query = ''), input?.focus())"
      >
        <Icon name="lucide:x" class="size-5" aria-hidden="true" />
      </button>
    </form>

    <p class="sr-only" role="status" aria-live="polite">{{ status }}</p>

    <div :id="listId">
      <ul v-if="!searchable && prompts?.length" class="mt-4 flex flex-wrap gap-2" aria-label="Example questions">
        <li v-for="prompt in prompts.slice(0, 5)" :key="prompt.text">
          <button
            type="button"
            class="ios-press rounded-full bg-white/12 px-4 py-2 text-left text-sm text-white ring-1 ring-white/25 backdrop-blur-sm hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:outline-none"
            @click="pick(prompt.text)"
          >
            {{ prompt.text }}
          </button>
        </li>
      </ul>

      <div v-else-if="searchable" class="card-surface mt-3 overflow-hidden p-2 text-ink">
        <ul v-if="top.length" class="divide-y divide-border/60">
          <li v-for="r in top" :key="r.kind + r.url + r.title">
            <component
              :is="r.external ? 'a' : resolveComponent('NuxtLink')"
              v-bind="r.external ? { href: r.url, target: '_blank', rel: 'noopener' } : { to: r.url }"
              data-home-result
              class="flex items-start gap-3 rounded-xl px-3 py-3 hover:bg-foreground/5 focus-visible:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            >
              <span
                class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-accent-ink"
              >
                <Icon :name="SEARCH_KIND_ICON[r.kind]" class="size-5" aria-hidden="true" />
              </span>
              <span class="min-w-0">
                <span class="block font-bold">{{ r.title }}</span>
                <span class="block text-sm text-ink-muted">
                  {{ SEARCH_KIND_NAME[r.kind] }}
                  <template v-if="r.need || r.summary">· {{ r.need || r.summary }}</template>
                </span>
              </span>
            </component>
          </li>
          <li v-if="total > top.length">
            <NuxtLink
              :to="{ path: '/search', query: { q: trimmed } }"
              data-home-result
              class="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-bold hover:bg-foreground/5 focus-visible:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            >
              See all {{ total }} results
              <Icon name="lucide:arrow-right" class="size-4" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else-if="pending" class="px-3 py-4 text-sm text-ink-muted" aria-hidden="true">Searching…</p>
        <p v-else-if="failed" class="px-3 py-4 text-ink-muted">
          Search is unavailable right now. You can still
          <NuxtLink to="/partners" class="font-bold text-ink underline">browse the partners</NuxtLink>
          .
        </p>
        <div v-else-if="empty" class="px-3 py-4">
          <p class="font-bold">Nothing matched “{{ trimmed }}”.</p>
          <p class="mt-1 text-sm text-ink-muted">
            Try fewer words, or
            <NuxtLink to="/partners" class="font-bold text-ink underline">see what partners offer</NuxtLink>
            .
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
