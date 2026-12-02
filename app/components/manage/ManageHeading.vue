<script setup lang="ts">
/**
 * ManageHeading: the title block of a /manage page.
 *   <ManageHeading eyebrow="Workspace" title="Hi, Sam" back="/manage">Lead text</ManageHeading>
 * Slots: default (lead), actions (right side on wide screens, below on phones).
 */
defineProps<{ title: string; eyebrow?: string; back?: string }>()
</script>

<template>
  <header class="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
    <div class="flex min-w-0 flex-col gap-2">
      <NuxtLink
        v-if="back"
        :to="back"
        class="ios-press -ml-1 inline-flex w-fit items-center gap-1 rounded-full px-1 text-sm text-ink-muted hover:text-foreground"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        Back
      </NuxtLink>
      <p v-if="eyebrow" class="eyebrow text-accent-ink">{{ eyebrow }}</p>
      <h1 class="font-serif text-3xl leading-tight text-balance md:text-4xl">{{ title }}</h1>
      <p v-if="$slots.default" class="max-w-2xl text-ink-muted"><slot /></p>
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 flex-wrap gap-2"><slot name="actions" /></div>
  </header>
</template>
