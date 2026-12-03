<script setup lang="ts" generic="T extends string | number | null | undefined = string">
/**
 * AppSelect: a native <select> (still the best picker on a phone) in the same 44px pill as AppInput, with our own
 * chevron 16px in from the right edge.
 *
 *   <AppSelect v-model="form.role" :options="[{ value: 'editor', label: 'Editor' }, { value: 'owner', label: 'Owner' }]" />
 *   <AppSelect v-model="county" :options="counties" placeholder="All counties" icon="map-pin" aria-label="County" />
 *
 * `options`: `{ value, label?, disabled? }` (the value is shown when there is no label; values may be numbers or null).
 * `placeholder` adds a first option whose value is the empty string. `icon` is a lucide name shown at the start.
 * `class` goes on the wrapper (width); every other attribute goes on the <select>. Inside an AppField the id and aria
 * attributes are set for you.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  options: readonly { value: T; label?: string; disabled?: boolean }[]
  placeholder?: string
  icon?: string
  class?: HTMLAttributes['class']
}>()
const model = defineModel<T>()
const field = useAppField()
</script>

<template>
  <div :class="cn('relative w-full', props.class)">
    <Icon
      v-if="props.icon"
      :name="`lucide:${props.icon}`"
      class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
    />
    <select
      v-bind="{ ...$attrs, ...field }"
      v-model="model"
      :class="
        cn(
          'glass-field h-11 w-full min-w-0 appearance-none truncate rounded-full pr-10 pl-4 text-base disabled:cursor-not-allowed disabled:opacity-50',
          props.icon && 'pl-11',
        )
      "
    >
      <option v-if="props.placeholder !== undefined" value="">{{ props.placeholder }}</option>
      <option v-for="o in props.options" :key="String(o.value)" :value="o.value" :disabled="o.disabled">
        {{ o.label ?? o.value }}
      </option>
    </select>
    <Icon
      name="lucide:chevron-down"
      class="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-muted"
    />
  </div>
</template>
