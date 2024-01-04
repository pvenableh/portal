<script setup>
const props = defineProps({
  image: {
    type: String,
    default: '47b6f3dc-c307-4d60-be2b-63a2bbb89d78',
  },
  title: {
    type: String,
    default: null,
  },
  text: {
    type: String,
    default: null,
  },
})
const image = ref('')

if (props.image) {
  image.value =
    'url(https://manage.so-tier.com/assets/' + props.image + '?key=medium)'
}
</script>
<template>
  <div class="callout-card" :style="'background-image:' + image">
    <h5>{{ title }}</h5>
    <div v-html="text"></div>
  </div>
</template>
<style scoped>
.callout-card {
  border-radius: 4px;
  background-color: rgba(0, 0, 0, 0.5);
  max-width: 300px;
  height: 350px;
  @apply w-full text-white flex items-center justify-center flex-col shadow-lg mb-8 bg-cover bg-center bg-no-repeat bg-blend-darken;
  @media (min-width: theme('screens.md')) {
  }
  h5 {
    color: var(--cyan2);
    font-size: 32px;
    @apply uppercase font-bold tracking-wide;
  }
}
</style>
