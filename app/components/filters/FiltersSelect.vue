<script setup lang="ts">
/** A native select (the best picker on a phone) in the portal's field style. An empty value means "all". */
defineProps<{ label: string; allLabel: string; options: { value: string; label?: string }[]; icon?: string }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <label class="glass-field flex min-h-11 items-center gap-2 px-3">
    <span class="sr-only">{{ label }}</span>
    <Icon :name="`lucide:${icon ?? 'list-filter'}`" class="size-4 shrink-0 text-ink-muted" />
    <select v-model="model" class="min-w-0 flex-1 bg-transparent py-2 outline-none">
      <option value="">{{ allLabel }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label ?? option.value }}
      </option>
    </select>
  </label>
</template>
