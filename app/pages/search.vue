<script setup lang="ts">
// /search?q=…: the same panel as the dialog, as a page, with the query kept in the address so a search can be shared.
const route = useRoute()
const router = useRouter()

const initial = typeof route.query.q === 'string' ? route.query.q : ''
const query = ref(initial)

watchDebounced(
  query,
  (value) => {
    const q = value.trim()
    router.replace({ query: q ? { q } : {} })
  },
  { debounce: 400 },
)

useHead({ title: computed(() => (query.value.trim() ? `Search: ${query.value.trim()}` : 'Search') + ' | So-Tier') })
useSeoMeta({ robots: 'noindex, follow' })
</script>

<template>
  <main class="mx-auto w-full max-w-3xl px-4 pt-28 pb-24 md:px-8">
    <h1 class="mb-6 text-3xl font-bold text-brand-navy">Search</h1>
    <SearchPanel v-model="query" :autofocus="!initial" />
  </main>
</template>
