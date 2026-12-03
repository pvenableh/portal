<script setup lang="ts">
/**
 * AppSwitch: an on/off switch (a native checkbox with `role="switch"`) in the brand accent, label on the right. The
 * whole row is the 44px target. Use it for a setting that takes effect; use AppCheckbox for a value in a form.
 *
 *   <AppSwitch v-model="enabled">Sync events every night</AppSwitch>
 *
 * `class` goes on the row; every other attribute goes on the <input>. Inside an AppField the id and aria attributes are
 * set for you.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label?: string; class?: HTMLAttributes['class'] }>()
const model = defineModel<boolean>({ default: false })
const field = useAppField()
</script>

<template>
  <label
    :class="
      cn(
        'relative flex min-h-11 w-fit cursor-pointer items-center gap-3 text-base has-disabled:cursor-not-allowed has-disabled:opacity-50',
        props.class,
      )
    "
  >
    <input v-bind="{ ...$attrs, ...field }" v-model="model" type="checkbox" role="switch" class="peer sr-only" />
    <span
      aria-hidden="true"
      class="relative h-7 w-12 shrink-0 rounded-full bg-foreground/20 transition-colors duration-(--duration-fast) peer-checked:bg-brand-navy peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--glass-focus)] peer-aria-invalid:ring-2 peer-aria-invalid:ring-destructive after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-(--duration-fast) after:ease-(--ease-ios) peer-checked:after:translate-x-5 dark:peer-checked:bg-brand-aqua"
    />
    <span>
      <slot>{{ props.label }}</slot>
    </span>
  </label>
</template>
