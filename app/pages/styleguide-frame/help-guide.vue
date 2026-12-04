<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): a guide page (/manage/help/<slug>) signed out, `?slug=` (default welcome)
// for a reader picked here (`?as=`). Sections, links and Related rows follow the reader as on the real page. Stubs
// render empty, marked. Not in the lab's nav.
import { GUIDES } from '#shared/guides'

useSeoMeta({ title: 'Lab: Guide', robots: 'noindex, nofollow' })

const slug = useQueryParam('slug', 'welcome')
const as = useQueryParam('as', 'member')
const who = computed(() => guideLabReader(as.value))
const g = computed(() => GUIDES.find((x) => x.slug === slug.value) ?? GUIDES[0]!)
const href = (x: { slug: string }) => `/styleguide-frame/help-guide?slug=${x.slug}&as=${as.value}`
</script>

<template>
  <ManagePage data-lab-page="help-guide">
    <ManageTitle :title="g.title" back="/styleguide-frame/help">{{ g.summary }} {{ g.minutes }} min read.</ManageTitle>
    <div class="mb-8 flex flex-col gap-3 rounded-[var(--radius-card)] border border-dashed border-border p-4">
      <p class="eyebrow text-ink-muted">Lab controls</p>
      <AppSelect v-model="as" :options="GUIDE_LAB_READERS" icon="user-round" aria-label="Read as" class="max-w-xs" />
    </div>
    <p v-if="!g.sections.length" class="text-ink-muted">A stub: no sections yet (hidden on the real pages).</p>
    <ManageGuideBody :guide="g" :who="who" :href="href" />
  </ManagePage>
</template>
