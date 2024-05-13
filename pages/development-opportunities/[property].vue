<script setup>
const route = useRoute()
const { readItems } = useDirectusItems();
const properties = await readItems('development_opportunities', {
  fields: ['*, images.directus_files_id, counties.counties_id.county, partners.partners_id.partner, partners.partners_id.email, partners.partners_id.phone'], filter: {
    url: {
      _eq: route.params.property,
    },
  },
})
// const { data: properties } = await useAsyncData('properties', () => {
//   return $directus.request(
//     $readItems('development_opportunities', {
//       filter: {
//         url: {
//           _eq: route.params.property,
//         },
//       },
//       fields: ['*, images.directus_files_id, counties.counties_id.county, partners.partners_id.partner, partners.partners_id.email, partners.partners_id.phone']
//     })
//   )
// })

const property = ref(properties.value[0])
if (!property.value) throw createError({
  statusCode: 404,
  statusMessage: 'Property Not Found'
})
const imageOne = ref('')

if (property.value.images.length) {
  imageOne.value = property.value.images[0].directus_files_id
}
const partner = ref({ partner: '', email: '', phone: '' })

if (property.value.partners.length && property.value.partners[0].partners_id) {

  partner.value.partner = property.value.partners[0].partners_id.partner
  partner.value.email = property.value.partners[0].partners_id.email
  partner.value.phone = property.value.partners[0].partners_id.phone
}
</script>
<template>
  <div class="investment mb-24 flex flex-col items-center justify-center">
    <div class="investment__intro flex w-full flex-col items-end justify-end bg-cover bg-center bg-center bg-no-repeat"
      :style="'background-image:url(https://manage.so-tier.com/assets/' +
        imageOne +
        '?key=large)'
        ">
      <div class="investment__intro-caption flex w-full flex-col items-start justify-end md:w-1/2">
        <h1>{{ property.title }}</h1>
        <h3>{{ property.city }}, NY / {{ property.type }} Opportunity</h3>
      </div>
    </div>
    <h2 class="investment__opportunity my-12 w-full px-2 text-center font-bold uppercase">
      {{ property.type }} Opportunity
    </h2>
    <div class="investment__content flex flex-col items-start justify-center md:flex-row">
      <div class="investment__content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <h3 class="investment__content-field border-t border-r">
          Project Name: <span v-if="property.title">{{ property.title }}</span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r">
          Location: <span v-if="property.location">{{ property.location }}</span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r">
          Total Project Size:
          <span v-if="property.size">${{ property.size.toLocaleString('en-US') }}</span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r border-b">
          Equity Amount Seeking:<span v-if="property.equity">
            ${{ property.equity.toLocaleString('en-US') }}</span><span v-else>N/A</span>
        </h3>
      </div>
      <div class="investment__content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <h3 class="investment__content-field md:border-t">
          Local Agency Partner:
          <span v-if="partner.partner">{{ partner.partner }}</span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t">
          Contact Email:
          <span v-if="partner.email"><a :href="'mailto:' + partner.email" target="_blank">{{
        partner.email
      }}</a></span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-b">
          Contact Phone:
          <span v-if="partner.phone">{{ partner.phone }}</span><span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-b">
          Sponsor:
          <span v-if="property.sponsor">{{ property.sponsor }}</span><span v-else>N/A</span>
        </h3>
      </div>
    </div>
    <div class="investment__callout flex w-full flex-col items-start justify-center pt-12 pb-4">
      <h4 class="py-6 font-bold uppercase">
        <span class="cyan-txt">Why </span>{{ property.title }}
        <span class="cyan-txt">is a</span> Great Opportunity.
      </h4>
      <div v-html="property.description"></div>
    </div>
    <div v-if="property.attributes"
      class="investment__callout flex w-full flex-col items-start justify-center pt-4 pb-12">
      <h5 class="py-6 uppercase">Other Site Attributes:</h5>
      <div v-html="property.attributes"></div>
    </div>
    <div class="investment__content flex flex-col items-start justify-center md:flex-row">
      <div class="investment__content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <div class="w-full border-t">
          <h3 class="investment__content-field">State / Local Incentives:</h3>
          <div class="investment__content-section" v-if="property.incentives" v-html="property.incentives" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
      <div class="investment__content-content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <h3 class="investment__content-field border-t md:border-l">
          Current Project Status:
          <span v-if="property.current_status">{{
        property.current_status
      }}</span><span v-else class="px-2 pb-6">N/A</span>
        </h3>
        <h3 class="investment__content-field border-t md:border-l">
          Current Land Control Status:
          <span v-if="property.land_status">{{ property.land_status }}</span><span v-else class="px-2 pb-6">N/A</span>
        </h3>
        <div class="w-full border-t md:border-l">
          <h3 class="investment__content-field">About the Market:</h3>
          <div class="investment__content-section" v-if="property.incentives" v-html="property.about_market" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
    </div>
    <div class="investment__content flex flex-col items-start justify-center md:flex-row">
      <div class="investment__content-col flex w-full flex-col items-start justify-center border-t md:w-1/2">
        <div class="w-full">
          <h3 class="investment__content-field">About the Sponsor:</h3>
          <div class="investment__content-section" v-if="property.about_sponsor" v-html="property.about_sponsor" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
      <div
        class="investment__content-col flex w-full flex-col items-start justify-center border-t md:w-1/2 md:border-l">
        <h3 class="investment__content-field">
          Economic / Social / Environmental Impact:
        </h3>
        <div class="investment__content-section" v-if="property.impact" v-html="property.impact" />
        <h3 v-else class="px-2 pb-6">N/A</h3>
      </div>
    </div>
  </div>
</template>

<style>
.investment {
  &__intro {
    height: 350px;

    @media (min-width: theme('screens.md')) {
      height: 500px;
    }

    &-caption {
      background: rgba(0, 0, 0, 0.5);
      color: var(--white);
      height: 100%;
      @apply p-8;

      h1 {
        font-size: 32px;
        line-height: 34px;
        @apply font-bold uppercase;

        @media (min-width: theme('screens.md')) {
          font-size: 42px;
          line-height: 44px;
        }
      }

      h3 {
        @apply uppercase;
      }
    }
  }

  &__opportunity {
    font-size: 4vw;
    line-height: 1em;
    @apply relative;

    @media (min-width: theme('screens.md')) {
      font-size: 48px;
    }
  }

  &__opportunity::after {
    content: '';
    width: 70%;
    height: 3px;
    background: var(--cyan2);
    bottom: -10px;
    left: 15%;
    @apply absolute;

    @media (min-width: theme('screens.xl')) {
      heigtht: 5px;
      left: 25%;
      width: 50%;
    }
  }

  &__content {
    font-size: 14px;
    max-width: 1024px;
    @apply w-full;

    &-field {
      color: rgba(0, 0, 0, 0.25);
      /* border-color: rgba(0, 0, 0, 0.25); */
      @apply w-full px-2 py-6 uppercase font-bold;

      span {
        color: var(--black);
        @apply font-bold;
      }
    }

    &-section {
      height: 100%;
      @apply w-full px-2 pb-6;
    }
  }

  &__callout {
    font-size: 14px;
    max-width: 1024px;
    @apply w-full px-2;

    h4 {
      font-size: 4vw;
      line-height: 1.2em;

      @media (min-width: theme('screens.md')) {
        font-size: 42px;
        line-height: 44px;
      }
    }

    h5 {
      color: var(--lightGrey);
    }
  }
}
</style>
