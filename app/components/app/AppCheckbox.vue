<script setup lang="ts">
/**
 * AppCheckbox: a native checkbox in the brand accent with its label on the right. The whole row is the 44px target.
 *
 *   <AppCheckbox v-model="values.free">Free to attend</AppCheckbox>
 *   <AppCheckbox v-model="agree" label="I agree" disabled />
 *
 * `class` goes on the row; every other attribute goes on the <input>. Inside an AppField the id and aria attributes are
 * set for you (give the AppField no label: this is the label).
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
        'flex min-h-11 w-fit cursor-pointer items-center gap-3 text-base has-disabled:cursor-not-allowed has-disabled:opacity-50',
        props.class,
      )
    "
  >
    <input
      v-bind="{ ...$attrs, ...field }"
      v-model="model"
      type="checkbox"
      class="size-5 shrink-0 accent-[var(--color-brand-navy)] aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-destructive dark:accent-[var(--color-brand-aqua)]"
    />
    <span>
      <slot>{{ props.label }}</slot>
    </span>
  </label>
</template>
