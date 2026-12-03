<script setup lang="ts">
/**
 * ManageHeading: the hero of a /manage page, in the portal's own look (brand navy, aqua eyebrow, light uppercase title),
 * a compact cousin of AppPageHeader. It is the first thing inside ManagePage: it runs up under the glass header and out
 * to the window's edges. The hero is a `.dark` subtree, so status pills, fields and buttons in it use their dark look.
 *   <ManageHeading eyebrow="Workspace" title="Hi, Sam" back="/manage">Lead text</ManageHeading>
 * Slots: default (lead), actions (right side on wide screens, below on phones).
 */
defineProps<{ title: string; eyebrow?: string; back?: string }>()
</script>

<template>
  <header
    class="manage-hero dark relative isolate mb-8 overflow-hidden bg-brand-navy pb-10 text-white md:mb-10 md:pb-12"
  >
    <div class="manage-hero-glow absolute inset-0 -z-10" aria-hidden="true" />
    <div class="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 md:flex-row md:items-end md:justify-between md:px-6">
      <div class="flex min-w-0 flex-col gap-2.5">
        <NuxtLink
          v-if="back"
          :to="back"
          class="ios-press -ml-1 inline-flex w-fit items-center gap-1 rounded-full px-1 text-sm text-white/70 hover:text-white"
        >
          <Icon name="lucide:chevron-left" class="size-4" />
          Back
        </NuxtLink>
        <p v-if="eyebrow" class="eyebrow text-brand-aqua">{{ eyebrow }}</p>
        <h1 class="font-light text-[clamp(2rem,6vw,3.5rem)] leading-[1.05] text-balance uppercase">{{ title }}</h1>
        <div v-if="$slots.default" class="max-w-2xl text-white/80 md:text-lg"><slot /></div>
      </div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2"><slot name="actions" /></div>
    </div>
  </header>
</template>

<style scoped>
/* Out to the window's edges from inside ManagePage's centered column, and back up under the floating header. */
.manage-hero {
  margin-inline: calc(50% - 50vw);
  margin-top: calc(-1 * (var(--header-h) + var(--safe-top) + 1.5rem));
  padding-top: calc(var(--header-h) + var(--safe-top) + 2.25rem);
}
.manage-hero-glow {
  background:
    radial-gradient(60% 120% at 100% 0%, color-mix(in srgb, var(--color-brand-aqua) 16%, transparent), transparent 70%),
    radial-gradient(40% 80% at 0% 100%, color-mix(in srgb, var(--color-brand-aqua) 7%, transparent), transparent 70%);
}
</style>
