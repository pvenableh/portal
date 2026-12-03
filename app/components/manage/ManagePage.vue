<script setup lang="ts">
/**
 * ManagePage: the frame of every /manage page, inside the site's own shell (glass header, phone toolbar, footer, which
 * never change here). From lg it is two columns, ManageNav's rail and the content, in a `max-w-6xl` column; below lg
 * ManageNav's strip sits above the content. The top padding clears the floating header and the bottom padding the phone
 * toolbar. `class` goes on the content column. Pages open with ManageTitle.
 *   <ManagePage class="flex flex-col gap-10"><ManageTitle title="…" />…</ManagePage>
 *   <ManagePage :nav="false">…</ManagePage>   (no workspace navigation: the invitation page)
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = withDefaults(defineProps<{ class?: HTMLAttributes['class']; nav?: boolean }>(), {
  class: undefined,
  nav: true,
})
</script>

<template>
  <div
    class="mx-auto w-full max-w-6xl px-4 pt-[calc(var(--header-h)+var(--safe-top)+1.5rem)] pb-16 md:px-6 md:pb-24"
    :class="nav && 'lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-stretch lg:gap-10'"
  >
    <ManageNav v-if="nav" />
    <div :class="cn('min-w-0', props.class)">
      <slot />
    </div>
  </div>
</template>
