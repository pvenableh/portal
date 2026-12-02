<script setup>
const props = defineProps({
  number: {
    type: String || Number,
    default: null,
  },
  text: {
    type: String,
    default: null,
  },
})
</script>
<template>
  <div class="stats-text">
    <p v-if="number" class="stats-text__number">{{ number }}</p>
    <p v-if="text" class="stats-text__text">{{ text }}s</p>
  </div>
</template>
<style scoped>
.stats-text {
    @apply flex flex-row uppercase;
    &__number{
        color: var(--white);
        @apply font-bold mr-2;
        @media (min-width: theme('screens.md')) {
        }
    }
    &__text{
        color: var(--cyan2);
        @media (min-width: theme('screens.md')) {
        }
    }
}
</style>
