<script setup lang="ts">
import type { News } from '#shared/directus/rows'

useHead({ title: 'News and stories' })
useSeoMeta({ description: 'News and stories about the Southern Tier region and its people.' })

const { data: news, status } = await useFetch<News[]>('/api/news', { default: () => [] })

const year = useQueryParam('year')
const q = useQueryParam('q')

const yearOf = (item: News) => item.date_published?.slice(0, 4) ?? ''
const years = computed(() =>
  [...new Set(news.value.map(yearOf).filter(Boolean))]
    .sort()
    .reverse()
    .map((value) => ({
      value,
      label: value,
      count: news.value.filter((item) => yearOf(item) === value).length,
    })),
)
const shown = computed(() => {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  return news.value.filter((item) => {
    if (year.value && yearOf(item) !== year.value) return false
    const text = `${item.title} ${stripHTML(item.article) ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
})
const active = computed(() => !!(year.value || q.value))
function clear() {
  year.value = ''
  q.value = ''
}
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="news-stories" question="What is new in the Southern Tier?" />

    <section class="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12" aria-label="News and stories">
      <div class="mb-6 flex flex-col gap-3">
        <FiltersSearch v-model="q" placeholder="Search stories" label="Search stories" class="md:max-w-xl" />
        <div class="flex flex-wrap items-center justify-between gap-2">
          <FiltersChips v-model="year" label="Year" all-label="All years" :options="years" />
          <AppButton v-if="active" variant="ghost" class="ml-auto" @click="clear">
            <Icon name="lucide:x" />
            Clear filters
          </AppButton>
        </div>
      </div>

      <div v-if="status === 'pending'" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AppSkeleton v-for="n in 6" :key="n" shape="card" />
      </div>
      <ul v-else-if="shown.length" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="item in shown" :key="item.id"><CardsNewsCard :article="item" /></li>
      </ul>
      <AppEmpty
        v-else
        icon="newspaper"
        title="No stories match"
        :description="active ? 'Try a different year or search.' : 'Stories will appear here as they are published.'"
      >
        <AppButton v-if="active" @click="clear">Clear filters</AppButton>
      </AppEmpty>
    </section>

    <AppNextStep
      title="Have a story the region should hear?"
      description="Partners can submit stories for our staff to review and publish. Or see what is coming up."
      :actions="[
        { label: 'Share a story', to: '/manage' },
        { label: 'See upcoming events', to: '/events', variant: 'outline' },
      ]"
    />
  </div>
</template>
