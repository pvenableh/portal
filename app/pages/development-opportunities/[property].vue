<script setup lang="ts">
import type { DevelopmentOpportunity } from '#shared/directus/schema'

const route = useRoute()
const assetUrl = useAssetUrl()

const { data } = await useFetch<DevelopmentOpportunity>(() => `/api/opportunities/${String(route.params.property)}`)
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Property Not Found', fatal: true })
const property = data as Ref<DevelopmentOpportunity>

const imageOne = computed(() => property.value.images[0]?.directus_files_id ?? '')
const partner = computed(() => {
  const found = property.value.partners[0]?.partners_id
  return { partner: found?.partner ?? '', email: found?.email ?? '', phone: found?.phone ?? '' }
})
</script>
<template>
  <div class="investment mb-24 flex flex-col items-center justify-center">
    <div
      class="investment__intro flex w-full flex-col items-end justify-end bg-cover bg-center bg-center bg-no-repeat"
      :style="{ backgroundImage: imageOne ? `url(${assetUrl(imageOne, 'large')})` : undefined }"
    >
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
          Project Name:
          <span v-if="property.title">{{ property.title }}</span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r">
          Location:
          <span v-if="property.location">{{ property.location }}</span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r">
          Total Project Size:
          <span v-if="property.size">${{ property.size.toLocaleString('en-US') }}</span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-r border-b">
          Equity Amount Seeking:
          <span v-if="property.equity">${{ property.equity.toLocaleString('en-US') }}</span>
          <span v-else>N/A</span>
        </h3>
      </div>
      <div class="investment__content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <h3 class="investment__content-field md:border-t">
          Local Agency Partner:
          <span v-if="partner.partner">{{ partner.partner }}</span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t">
          Contact Email:
          <span v-if="partner.email">
            <a :href="'mailto:' + partner.email" target="_blank">{{ partner.email }}</a>
          </span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-t border-b">
          Contact Phone:
          <span v-if="partner.phone">{{ partner.phone }}</span>
          <span v-else>N/A</span>
        </h3>
        <h3 class="investment__content-field border-b">
          Sponsor:
          <span v-if="property.sponsor">{{ property.sponsor }}</span>
          <span v-else>N/A</span>
        </h3>
      </div>
    </div>
    <div class="investment__callout flex w-full flex-col items-start justify-center pt-12 pb-4">
      <h4 class="py-6 font-bold uppercase">
        <span class="cyan-txt">Why</span>
        {{ property.title }}
        <span class="cyan-txt">is a</span>
        Great Opportunity.
      </h4>
      <div v-html="property.description"></div>
    </div>
    <div
      v-if="property.attributes"
      class="investment__callout flex w-full flex-col items-start justify-center pt-4 pb-12"
    >
      <h5 class="py-6 uppercase">Other Site Attributes:</h5>
      <div v-html="property.attributes"></div>
    </div>
    <div class="investment__content flex flex-col items-start justify-center md:flex-row">
      <div class="investment__content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <div class="w-full border-t">
          <h3 class="investment__content-field">State / Local Incentives:</h3>
          <div v-if="property.incentives" class="investment__content-section" v-html="property.incentives" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
      <div class="investment__content-content-col flex w-full flex-col items-start justify-center md:w-1/2">
        <h3 class="investment__content-field border-t md:border-l">
          Current Project Status:
          <span v-if="property.current_status">{{ property.current_status }}</span>
          <span v-else class="px-2 pb-6">N/A</span>
        </h3>
        <h3 class="investment__content-field border-t md:border-l">
          Current Land Control Status:
          <span v-if="property.land_status">{{ property.land_status }}</span>
          <span v-else class="px-2 pb-6">N/A</span>
        </h3>
        <div class="w-full border-t md:border-l">
          <h3 class="investment__content-field">About the Market:</h3>
          <div v-if="property.about_market" class="investment__content-section" v-html="property.about_market" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
    </div>
    <div class="investment__content flex flex-col items-start justify-center md:flex-row">
      <div class="investment__content-col flex w-full flex-col items-start justify-center border-t md:w-1/2">
        <div class="w-full">
          <h3 class="investment__content-field">About the Sponsor:</h3>
          <div v-if="property.about_sponsor" class="investment__content-section" v-html="property.about_sponsor" />
          <h3 v-else class="px-2 pb-6">N/A</h3>
        </div>
      </div>
      <div
        class="investment__content-col flex w-full flex-col items-start justify-center border-t md:w-1/2 md:border-l"
      >
        <h3 class="investment__content-field">Economic / Social / Environmental Impact:</h3>
        <div v-if="property.impact" class="investment__content-section" v-html="property.impact" />
        <h3 v-else class="px-2 pb-6">N/A</h3>
      </div>
    </div>
  </div>
</template>

<style>
@reference "~/assets/css/main.css";

.investment {
  &__intro {
    height: 350px;

    @media (min-width: 48rem) {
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

        @media (min-width: 48rem) {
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

    @media (min-width: 48rem) {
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

    @media (min-width: 80rem) {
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

      @media (min-width: 48rem) {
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
