<script setup lang="ts">
import { SEARCH_MAX_LENGTH } from '#shared/search'

/**
 * PartnersAsk: say what you need in your own words ("help finding a site"). The text goes through the same search as the
 * rest of the site; the services it finds (and the staff phrases behind them) come back as chips to add to the finder.
 * Nothing is chosen for the visitor: they tap a suggestion to select it.
 */
const props = defineProps<{ selected: string[] }>()
const emit = defineEmits<{ add: [slug: string] }>()

const query = ref('')
const { trimmed, searchable, results, pending, failed, empty } = useSearch(query)

const suggestions = computed(() =>
  results.value.results
    .filter((r) => r.kind === 'service')
    .map((r) => ({
      slug: new URL(r.url, 'https://so-tier.com').searchParams.get('need') ?? '',
      title: r.title,
      why: r.matched?.[0],
    }))
    .filter((s) => s.slug)
    .slice(0, 4),
)
const fresh = computed(() => suggestions.value.filter((s) => !props.selected.includes(s.slug)))
const input = ref<HTMLInputElement | null>(null)
</script>

<template>
  <div>
    <form role="search" class="relative" @submit.prevent>
      <label for="partner-ask" class="sr-only">Describe what you need in your own words</label>
      <Icon
        name="lucide:sparkles"
        class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        id="partner-ask"
        ref="input"
        v-model="query"
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :maxlength="SEARCH_MAX_LENGTH"
        placeholder="Or describe it: “help finding a site”"
        class="h-12 w-full rounded-full bg-surface-raised pr-12 pl-12 text-base text-ink ring-1 ring-border outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-brand-aqua [&::-webkit-search-cancel-button]:appearance-none"
      />
      <button
        v-if="query"
        type="button"
        class="ios-press absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
        aria-label="Clear"
        @click="((query = ''), input?.focus())"
      >
        <Icon name="lucide:x" class="size-5" aria-hidden="true" />
      </button>
    </form>

    <div aria-live="polite" class="mt-3 min-h-6 text-sm">
      <p v-if="searchable && pending" class="text-ink-muted">Looking for matching services…</p>
      <p v-else-if="searchable && failed" class="text-ink-muted">
        Search is unavailable right now. Pick from the services above.
      </p>
      <template v-else-if="searchable && suggestions.length">
        <p v-if="fresh.length" class="mb-2 text-ink-muted">That sounds like:</p>
        <p v-else class="text-ink-muted">Those services are already selected.</p>
        <ul class="flex flex-wrap gap-2">
          <li v-for="s in fresh" :key="s.slug">
            <button
              v-haptic
              type="button"
              class="ios-press inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-aqua px-4 py-2 text-sm font-bold text-brand-navy focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              @click="(emit('add', s.slug), (query = ''))"
            >
              <Icon name="lucide:plus" class="size-4" aria-hidden="true" />
              {{ s.title }}
            </button>
          </li>
        </ul>
      </template>
      <p v-else-if="searchable && empty" class="text-ink-muted">
        No service matches “{{ trimmed }}”. Try other words, or pick from the list above.
      </p>
    </div>
  </div>
</template>
