<script setup lang="ts">
/**
 * ManageFrame: the frame around every /manage page, rendered once by pages/manage.vue so it stays put while the pages in
 * it change. From lg it is two columns in a `max-w-6xl` column, ManageNav's rail and the content; below lg ManageNav's
 * strip sits above the content. The top padding clears the floating header and the bottom padding the phone toolbar.
 * It is at least the window's full height (`lvh`, the height with the browser's bars hidden, so whatever the bars do), so
 * the footer starts below the fold: a page that is short, or short while its data loads, never brings the footer up into
 * view and then pushes it down again, and a slide to a shorter page leaves it out of sight.
 *
 * The content column (`data-page-frame`) holds the nested <NuxtPage>: a link between two /manage pages slides only that
 * column (utils/pageSlide.ts), so the rail and the strip never move or re-render. `nav: false` drops the navigation
 * (the invitation page, through its `manageNav: false` page meta). The styleguide passes its own mock nav and pages:
 *   <ManageFrame :nav="nav"><NuxtPage /></ManageFrame>
 *   <ManageFrame><template #nav><ManageNav :items="…" /></template><Transition …>…</Transition></ManageFrame>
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
    :class="
      cn(
        'mx-auto min-h-lvh w-full max-w-6xl px-4 pt-[calc(var(--header-h)+var(--safe-top)+1.5rem)] pb-16 md:px-6 md:pb-24',
        nav && 'lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-stretch lg:gap-10',
        props.class,
      )
    "
  >
    <slot v-if="nav" name="nav"><ManageNav /></slot>
    <div data-page-frame class="min-w-0">
      <slot />
    </div>
  </div>
</template>
