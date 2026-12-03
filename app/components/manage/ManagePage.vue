<script setup lang="ts">
/**
 * ManagePage: the frame of every /manage page, inside the site's own shell (glass header, phone toolbar, footer). The
 * top padding clears the floating header, so content and loading states never sit under it; ManageHeading pulls its
 * navy hero back up behind the header and out to the window's edges.
 *   <ManagePage class="flex flex-col gap-10"><ManageHeading title="…" />…</ManagePage>
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div
    :class="
      cn(
        'mx-auto w-full max-w-5xl px-4 pt-[calc(var(--header-h)+var(--safe-top)+1.5rem)] pb-16 md:px-6 md:pb-24',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
