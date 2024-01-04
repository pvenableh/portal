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
  shadow: {
    type: Boolean,
    default: false,
  },
})
</script>
<template>
  <h1
    class="page__heading-one"
    :style="'color: ' + color"
    :class="{ 'text-shadow': shadow }"
  >
    {{ title }}
  </h1>
</template>
<style scoped></style>
