<script setup lang="ts" generic="T extends string | number | null | undefined = string">
/**
 * AppInput: the portal's one-line text field, the shadcn Input as a 44px pill (16px text, so iOS never zooms).
 *
 *   <AppInput v-model="form.email" type="email" autocomplete="email" />
 *   <AppInput v-model="q" type="search" icon="search" placeholder="Search" aria-label="Search partners" />
 *   <AppInput v-model="price" inputmode="decimal"><template #trailing><span class="pr-3 text-ink-muted">USD</span></template></AppInput>
 *
 * `icon` is a lucide name shown at the start. The `trailing` slot sits inside the pill at the end (a clear button, a
 * unit). The pill is a shell around the stock input (so the look never fights the base classes): `class` goes on the
 * shell (width, grid placement); every other attribute goes on the <input>. Inside an AppField the id and aria
 * attributes are set for you.
 */
import type { HTMLAttributes } from 'vue'
import { Input } from '~/components/ui/input'
import { cn } from '~/utils/cn'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ icon?: string; class?: HTMLAttributes['class'] }>()
const model = defineModel<T>()
const field = useAppField()
</script>

<template>
  <div :class="cn('glass-field relative h-11 w-full rounded-full', props.class)">
    <Icon
      v-if="props.icon"
      :name="`lucide:${props.icon}`"
      class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
    />
    <Input
      v-bind="{ ...$attrs, ...field }"
      :model-value="model ?? ''"
      :class="
        cn(
          'h-full rounded-full border-0 bg-transparent px-4 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent',
          props.icon && 'pl-11',
          $slots.trailing && 'pr-11',
        )
      "
      @update:model-value="model = $event as T"
    />
    <span v-if="$slots.trailing" class="absolute inset-y-0 right-1.5 flex items-center">
      <slot name="trailing" />
    </span>
  </div>
</template>
