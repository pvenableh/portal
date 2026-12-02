<script setup lang="ts">
/**
 * AppEmpty: nothing here yet / nothing matched. Say what happened and what to do next.
 *   <AppEmpty icon="search-x" title="No partners match" description="Try fewer filters."><AppButton @click="reset">Reset</AppButton></AppEmpty>
 * Slot: default (the action).
 */
withDefaults(defineProps<{ icon?: string; title: string; description?: string }>(), { icon: 'inbox', description: undefined })
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col items-center gap-3 px-6 py-12 text-center">
    <span class="grid size-14 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground">
      <Icon :name="`lucide:${icon}`" class="size-7" />
    </span>
    <h3 class="font-regular text-lg">{{ title }}</h3>
    <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
    <div v-if="$slots.default" class="mt-2"><slot /></div>
  </div>
</template>
