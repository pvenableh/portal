<script setup lang="ts">
/** A search field for list filters: 16px (no iOS zoom), debounced, with a clear button. `v-model` is the settled text. */
const props = withDefaults(defineProps<{ placeholder?: string; label?: string }>(), {
  placeholder: 'Search',
  label: 'Search',
})
const model = defineModel<string>({ default: '' })

const text = ref(model.value)
watchDebounced(text, (value) => (model.value = value.trim()), { debounce: 250 })
watch(model, (value) => {
  if (value !== text.value.trim()) text.value = value
})
</script>

<template>
  <label class="glass-field flex min-h-11 items-center gap-2 px-3">
    <Icon name="lucide:search" class="size-4 shrink-0 text-ink-muted" />
    <span class="sr-only">{{ props.label }}</span>
    <input
      v-model="text"
      type="search"
      inputmode="search"
      :placeholder="props.placeholder"
      class="min-w-0 flex-1 bg-transparent py-2 outline-none"
    />
  </label>
</template>
