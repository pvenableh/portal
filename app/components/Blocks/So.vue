<script setup>
const props = defineProps({
  height: {
    type: String,
    default: '4px',
  },
})
</script>
<template>
  <span class="so">So</span>
</template>
<style scoped>
.so {
  @apply relative;
}
.so::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 100%;
  height: v-bind(height);
  background-color: var(--cyan2);
  @media (min-width: theme('screens.md')) {
    bottom: 0px;
  }
}
</style>
