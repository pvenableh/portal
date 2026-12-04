<script setup lang="ts">
/**
 * ManageGuideBody: a guide page's body under its ManageTitle: the guide (ManageGuide), its Related rows (only guides
 * this reader may read) and an AppNextStep to the page the guide is about. `href` builds a related guide's link
 * (default `/manage/help/<slug>`; the styleguide mock passes its own).
 *   <ManageGuideBody :guide="g" :who="who" />
 */
import type { Guide, GuideReader } from '#shared/guides'
import { guidePage, relatedFor } from '#shared/guides'

const props = withDefaults(defineProps<{ guide: Guide; who: GuideReader; href?: (g: Guide) => string }>(), {
  href: (g: Guide) => `/manage/help/${g.slug}`,
})
const uid = useId()
const related = computed(() => relatedFor(props.guide, props.who))
const page = computed(() => guidePage(props.guide, props.who))
</script>

<template>
  <div class="flex flex-col gap-10">
    <ManageGuide :guide="guide" :who="who" />

    <section v-if="related.length" :aria-labelledby="`${uid}-related`" class="flex flex-col gap-2">
      <h2 :id="`${uid}-related`" class="eyebrow px-1 text-ink-muted">Related</h2>
      <ul class="ios-group max-w-2xl">
        <li v-for="g in related" :key="g.slug"><ManageGuideRow :guide="g" :to="href(g)" /></li>
      </ul>
    </section>

    <AppNextStep
      v-if="page"
      class="px-0! md:px-0!"
      title="Ready to try it?"
      :actions="[{ label: page.label, to: page.to }]"
    />
  </div>
</template>
