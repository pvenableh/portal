<script setup lang="ts">
/**
 * ManageActionBar: the sticky glass bar of actions at the end of a form, a review or a batch selection.
 *
 *   <ManageActionBar>
 *     <template #lead>3 selected</template>
 *     <AppButton variant="brand" size="default">Approve 3</AppButton>
 *   </ManageActionBar>
 *
 * On phones it floats above the toolbar, from md (no toolbar) 1rem above the bottom edge. It stays in the flow at the
 * end of its parent, so scrolled to the end it sits below the last field, not over it. Every direct child is at least
 * 44px tall. `:sticky="false"` for previews.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = withDefaults(defineProps<{ sticky?: boolean; class?: HTMLAttributes['class'] }>(), {
  sticky: true,
  class: undefined,
})
</script>

<template>
  <div
    :class="
      cn(
        'z-20 flex',
        props.sticky && 'sticky bottom-[calc(var(--toolbar-h)+var(--safe-bottom)+1.25rem)] md:bottom-4',
        props.class,
      )
    "
  >
    <div
      class="glass flex w-full flex-wrap items-center gap-2 rounded-[1.75rem] p-2 sm:w-auto *:min-h-11 [&>button]:flex-1 sm:[&>button]:flex-none"
    >
      <p v-if="$slots.lead" class="flex w-full items-center px-3 text-sm sm:w-auto" aria-live="polite">
        <slot name="lead" />
      </p>
      <slot />
    </div>
  </div>
</template>
