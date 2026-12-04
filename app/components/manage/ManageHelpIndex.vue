<script setup lang="ts">
/**
 * ManageHelpIndex: the Help index's body. A filter (title and summary, on the client) above the guides grouped by topic
 * in `ios-group` rows. `href` builds a guide's link (default `/manage/help/<slug>`; the styleguide mock passes its own).
 *   <ManageHelpIndex :guides="guidesFor(who)" />
 */
import type { Guide } from '#shared/guides'
import { guidesByTopic, matchesGuide } from '#shared/guides'

const props = withDefaults(defineProps<{ guides: Guide[]; href?: (g: Guide) => string }>(), {
  href: (g: Guide) => `/manage/help/${g.slug}`,
})
const uid = useId()
const query = ref('')
const groups = computed(() => guidesByTopic(props.guides.filter((g) => matchesGuide(g, query.value))))
</script>

<template>
  <div class="flex flex-col gap-8">
    <AppInput
      v-model="query"
      type="search"
      icon="search"
      placeholder="Filter guides"
      aria-label="Filter guides"
      autocomplete="off"
      class="max-w-md"
    />

    <section
      v-for="(group, i) in groups"
      :key="group.topic"
      :aria-labelledby="`${uid}-${i}`"
      class="flex flex-col gap-2"
    >
      <h2 :id="`${uid}-${i}`" class="eyebrow px-1 text-ink-muted">{{ group.topic }}</h2>
      <ul class="ios-group max-w-2xl">
        <li v-for="g in group.guides" :key="g.slug"><ManageGuideRow :guide="g" :to="href(g)" /></li>
      </ul>
    </section>

    <div v-if="!groups.length" class="ios-group max-w-2xl">
      <AppEmpty
        icon="search-x"
        :title="query ? 'No guides match' : 'No guides yet'"
        :description="query ? 'Try fewer or different words.' : 'Guides for Manage will show here.'"
      >
        <AppButton v-if="query" variant="outline" size="sm" @click="query = ''">Clear filter</AppButton>
      </AppEmpty>
    </div>
  </div>
</template>
