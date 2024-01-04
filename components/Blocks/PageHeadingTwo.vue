<script setup>
const props = defineProps({
  title: {
    type: String,
    default: null,
  },
  color: {
    type: String,
    default: 'var(--navy)',
  },
})
</script>
<template>
  <h2 class="page__heading-two" :style="'color: ' + color">{{ title }}</h2>
</template>
<style scoped></style>
