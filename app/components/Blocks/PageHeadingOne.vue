<script setup lang="ts">
withDefaults(defineProps<{ title?: string; color?: string; shadow?: boolean }>(), {
  title: '',
  color: 'var(--navy)',
  shadow: false,
})
</script>
<template>
  <h1 class="page__heading-one" :style="'color: ' + color" :class="{ 'text-shadow': shadow }">
    {{ title }}
  </h1>
</template>
<style scoped></style>
