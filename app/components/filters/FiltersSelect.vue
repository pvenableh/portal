<script setup lang="ts">
/**
 * A list filter: AppSelect with an icon and an "all" option. An empty value means "all". In a /manage page a new choice
 * brings the list back into view if the window has scrolled past it (useInPageReveal).
 */
defineProps<{ label: string; allLabel: string; options: { value: string; label?: string }[]; icon?: string }>()
const model = defineModel<string>({ default: '' })
const select = ref<{ $el: HTMLElement } | null>(null)
const reveal = useInPageReveal()
function pick(value: string | undefined) {
  model.value = value ?? ''
  reveal(select.value?.$el)
}
</script>

<template>
  <AppSelect
    ref="select"
    :model-value="model"
    :options="options"
    :placeholder="allLabel"
    :icon="icon ?? 'list-filter'"
    :aria-label="label"
    @update:model-value="pick"
  />
</template>
