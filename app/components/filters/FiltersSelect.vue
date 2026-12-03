<script setup lang="ts">
/** A list filter: AppSelect with an icon and an "all" option. An empty value means "all". */
defineProps<{ label: string; allLabel: string; options: { value: string; label?: string }[]; icon?: string }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <AppSelect
    v-model="model"
    :options="options"
    :placeholder="allLabel"
    :icon="icon ?? 'list-filter'"
    :aria-label="label"
  />
</template>
