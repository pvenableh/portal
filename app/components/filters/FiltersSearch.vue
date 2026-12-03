<script setup lang="ts">
/** A search field for list filters: AppInput with a search icon, debounced. `v-model` is the settled text. */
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
  <AppInput
    v-model="text"
    type="search"
    inputmode="search"
    icon="search"
    :placeholder="props.placeholder"
    :aria-label="props.label"
  />
</template>
