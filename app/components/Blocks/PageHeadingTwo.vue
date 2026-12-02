<script setup lang="ts">
withDefaults(defineProps<{ title?: string; color?: string }>(), { title: '', color: 'var(--navy)' })
</script>
<template>
  <h2 class="page__heading-two" :style="'color: ' + color">{{ title }}</h2>
</template>
<style scoped></style>
