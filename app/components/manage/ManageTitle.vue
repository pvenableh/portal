<script setup lang="ts">
/**
 * ManageTitle: how a /manage page opens. Function first: an optional back link, a sentence-case title at regular
 * weight, one optional line of muted lead, and the page's actions (right on wide screens, below on phones). It sits on
 * the page background, inside ManagePage's content column; no hero, no `.dark` subtree.
 *   <ManageTitle title="Review" back="/manage">Approve or return what partners sent.<template #actions>…</template></ManageTitle>
 * Slots: default (lead), actions.
 */
defineProps<{ title: string; back?: string }>()
</script>

<template>
  <header class="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
      <NuxtLink
        v-if="back"
        :to="back"
        class="ios-press -ml-1 inline-flex w-fit items-center gap-0.5 rounded-full px-1 py-1 text-sm text-ink-muted hover:text-foreground"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        Back
      </NuxtLink>
      <h1 class="font-regular text-2xl leading-tight text-balance md:text-3xl">{{ title }}</h1>
      <div v-if="$slots.default" class="max-w-2xl text-ink-muted"><slot /></div>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2 md:max-w-[50%] md:justify-end">
      <slot name="actions" />
    </div>
  </header>
</template>
