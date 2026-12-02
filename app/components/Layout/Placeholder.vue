<template>
    <div class="
      flex flex-col
      items-center
      justify-center
      mx-auto
      relative
      min-h-screen
      -mt-[80px]
      placeholder">
        <h2 v-if="title">{{ title }}</h2>
        <p v-if="description">{{ description }}</p>
        <h5 v-else>Coming soon.</h5>
    <p>dsfsdaf</p>
    </div>
</template>
<script setup>
const props = defineProps({
    title: {
        type: String,
        default: null,
    },
    description: {
        type: String,
        default: null,
    },
})
</script>
<style lang="css">
.placeholder {
    @media (min-width: theme('screens.lg')) {}

    h2 {
        @apply uppercase tracking-wider pb-1;

        @media (min-width: theme('screens.lg')) {
            font-size: 12px;
            letter-spacing: 0.35em;
        }
    }

    h5 {}
}
</style>