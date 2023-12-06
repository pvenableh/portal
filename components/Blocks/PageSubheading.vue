<script setup>
const props = defineProps({
  title: {
    type: String,
    default: null,
  },
})
</script>
<template>
  <div class="flex items-center justify-center page__subheading">
    <BlocksSubtitleText :title="title" />
  </div>
</template>
<style scoped>
.page__subheading {
  font-size: 6vw;
  line-height: 1.2em;
  @apply font-bold uppercase w-auto;
  @media (min-width: theme('screens.md')) {
    font-size: 4vw;
  }
  .page__subtitle {
    border-bottom: 4px solid var(--cyan2);
    @apply px-4;
  }
}
</style>
