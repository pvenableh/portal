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
  <h2 class="page__subtitle">{{ title }}</h2>
</template>
<style scoped>
.page__subtitle {
    color: v-bind(color);
    @media (min-width: theme('screens.md')) {
    }
}
</style>