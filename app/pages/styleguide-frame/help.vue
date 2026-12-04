<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): the Help index (/manage/help) signed out, for a reader picked here. "Show
// stubs" lists the guides not written yet too, so the groups can be seen while they are stubs. Not in the lab's nav.
import { GUIDES, guidesFor, inAudience } from '#shared/guides'

useSeoMeta({ title: 'Lab: Help', robots: 'noindex, nofollow' })

const as = useQueryParam('as', 'member')
const stubs = ref(true)
const who = computed(() => guideLabReader(as.value))
const guides = computed(() =>
  stubs.value ? GUIDES.filter((g) => inAudience(g.audience, who.value)) : guidesFor(who.value),
)
const href = (g: { slug: string }) => `/styleguide-frame/help-guide?slug=${g.slug}&as=${as.value}`
</script>

<template>
  <ManagePage data-lab-page="help">
    <ManageTitle title="Help">Short guides to everything you can do in Manage.</ManageTitle>
    <div class="mb-8 flex flex-col gap-3 rounded-[var(--radius-card)] border border-dashed border-border p-4">
      <p class="eyebrow text-ink-muted">Lab controls</p>
      <AppSelect v-model="as" :options="GUIDE_LAB_READERS" icon="user-round" aria-label="Read as" class="max-w-xs" />
      <AppSwitch v-model="stubs">Show stubs</AppSwitch>
    </div>
    <ManageHelpIndex :guides="guides" :href="href" />
  </ManagePage>
</template>
