<script setup>
const props = defineProps({
  property: {
    type: Object,
    default: null,
  },
})
let link
if (props.property.url) {
  link = '/development-opportunities/' + props.property.url
} else {
  link = '/investments'
}
let imageOne
let imageTwo
if (props.property.images.length) {
  imageOne = props.property.images[0].directus_files_id
}
if (props.property.images.length > 1) {
  imageTwo = props.property.images[1].directus_files_id
}
function truncate(data, num) {
  const reqdString = data.split('').slice(0, num).join('')
  return reqdString
}
</script>
<template>
  <nuxt-link :to="link" class="flex items-center justify-center flex-col md:flex-row property-card">
    <div
      class="flex items-center justify-center flex-col bg-center bg-no-repeat bg-cover bg-center property-card__header"
      :style="'background-image:url(https://manage.so-tier.com/assets/' +
    imageOne +
    '?key=small)'
    ">
      <h1 v-if="property.title">{{ property.title }}</h1>
      <h5 v-if="property.type">{{ property.type }}</h5>
      <h3 v-if="property.size">Project Size</h3>
      <h4 v-if="property.size">${{ property.size.toLocaleString('en-US') }}</h4>
    </div>
    <div class="flex items-center justify-center flex-col property-card__body">
      <h3>Location</h3>
      <h4 v-if="property.address">{{ property.address }} {{ property.city }}, {{ property.state }}</h4>
      <h3 v-if="property.partners.length">Partners</h3>
      <h4 v-if="property.partners.length">

        <span v-for="(partner, index) in property.partners" :key="index" class="block uppercase">{{
    partner.partners_id.partner }}</span>
      </h4>
      <h3 class="hidden">Sponsor</h3>
    </div>
    <div class="flex items-center justify-center flex-col property-card__footer">
      <div v-if="property.description" v-html="truncate(property.description, 220) "></div>
      <p class="more-btn">
        Learn More
        <UIcon name="i-heroicons-arrow-right inline-block heroicon-sw-1" />
      </p>
    </div>
  </nuxt-link>
</template>
<style scoped>
.property-card {
  border: thin solid rgba(0, 0, 0, 0.05);
  border-radius: 2px;
  @apply shadow-lg mb-8;

  @media (min-width: theme('screens.md')) {
    height: 250px;
  }

  &__header {
    background-color: rgba(0, 0, 0, 0.65);
    background-blend-mode: darken;
    color: var(--white);
    height: 250px;
    width: 350px;

    @media (min-width: theme('screens.md')) {
      height: 250px;
      width: 300px;
    }

    @media (min-width: theme('screens.lg')) {
      height: 250px;
    }

    h1 {
      font-size: 18px;
      line-height: 20px;
      color: var(--white);
      @apply text-center tracking-wider font-bold uppercase mt-4 mb-6;

      @media (min-width: theme('screens.md')) {
        font-size: 16px;
        line-height: 20px;
      }

      @media (min-width: theme('screens.lg')) {
        font-size: 18px;
        line-height: 19px;
      }
    }

    h1::after {
      background: var(--white);
    }

    h5 {
      font-size: 12px;
      color: var(--cyan2);
      @apply tracking-wider font-bold uppercase mb-4;
    }

    h3 {
      font-size: 12px;
      @apply tracking-wider font-bold uppercase mt-4;
    }

    h4 {
      font-size: 12px;
      color: var(--cyan2);
      @apply tracking-wider font-bold uppercase mb-4;
    }
  }

  &__body {
    width: 350px;
    @apply p-6 text-center;

    @media (min-width: theme('screens.md')) {
      height: 250px;
      width: 250px;
    }

    @media (min-width: theme('screens.lg')) {
      height: 250px;
      width: 350px;
    }

    h3 {
      font-size: 12px;
      color: var(--lightGrey);
      @apply tracking-wider font-bold uppercase mt-4;
    }

    h4 {
      font-size: 12px;
      /* color: var(--grey); */
      @apply tracking-wider font-bold uppercase mb-4;
    }
  }

  &__footer {
    font-size: 12px;
    width: 350px;

    @media (min-width: theme('screens.md')) {
      height: 250px;
      width: 250px;
    }

    @media (min-width: theme('screens.lg')) {
      height: 250px;
      width: 350px;
    }

    @apply p-6;

    .more-btn {
      /* color: var(--cyan2); */
      @apply uppercase font-bold tracking-wide mt-8;

      .heroicon-sw-1 {
        width: 20px;
        margin-top: -3px;
        @apply ml-2;
      }
    }
  }
}
</style>
