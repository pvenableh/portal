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
  <h1 class="page__heading-one" :style="'color: ' + color">
    {{ title }}
  </h1>
</template>
<style scoped></style>
