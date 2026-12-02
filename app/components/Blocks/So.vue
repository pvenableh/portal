<script setup lang="ts">
withDefaults(defineProps<{ height?: string }>(), { height: '4px' })
</script>
<template>
  <span class="so">So</span>
</template>
<style scoped>
@reference "~/assets/css/main.css";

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
  @media (min-width: 48rem) {
    bottom: 0px;
  }
}
</style>
