<script setup lang="ts" generic="T extends string | number | null | undefined = string">
/**
 * AppTextarea: the shadcn Textarea in the field look. Its corner is the pill's 22px (`--radius-field-multiline`), so a
 * one-line textarea and an AppInput match.
 *
 *   <AppTextarea v-model="draft.description" :rows="7" />
 *
 * `class` and every other attribute go on the <textarea>. Inside an AppField the id and aria attributes are set for you.
 */
import type { HTMLAttributes } from 'vue'
import { Textarea } from '~/components/ui/textarea'
import { cn } from '~/utils/cn'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const model = defineModel<T>()
const field = useAppField()
</script>

<template>
  <div class="glass-field flex w-full rounded-[var(--radius-field-multiline)]">
    <Textarea
      v-bind="{ ...$attrs, ...field }"
      :model-value="model ?? ''"
      :class="
        cn(
          'rounded-[inherit] border-0 bg-transparent px-4 py-3 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent',
          props.class,
        )
      "
      @update:model-value="model = $event as T"
    />
  </div>
</template>
