<script setup lang="ts">
/**
 * ManagePage: the root of every /manage page, inside ManageFrame's content column (pages/manage.vue renders the frame and
 * ManageNav once, so they stay still while pages change). It is the element that slides between two /manage pages, so a
 * page has it as its only root. `class` goes on it. Pages open with ManageTitle.
 *   <ManagePage class="flex flex-col gap-10"><ManageTitle title="…" />…</ManagePage>
 *   definePageMeta({ manageNav: false })   (no workspace navigation: the invitation page)
 *
 * In-page tabs and filters inside it (AppSegmented, FiltersChips, FiltersSelect) bring the content they change back into
 * view when the window has scrolled past it (useInPageReveal, utils/pageScroll.ts), so no page has to do it itself.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const root = ref<HTMLElement | null>(null)
provideInPageReveal(root)
</script>

<template>
  <div ref="root" :class="cn('min-w-0', props.class)">
    <slot />
  </div>
</template>
