<script setup lang="ts">
import type { Partner } from '#shared/directus/schema'

const props = defineProps<{ partner: Partner }>()

const assetUrl = useAssetUrl()
const image = computed(() => (props.partner.logo ? `url(${assetUrl(props.partner.logo, 'medium')})` : ''))
const serviceName = (service: Partner['service_one']) => (service && typeof service === 'object' ? service.name : null)
const services = computed(() =>
  [props.partner.service_one, props.partner.service_two, props.partner.service_three, props.partner.service_four]
    .map(serviceName)
    .filter((name): name is string => !!name),
)
</script>
<template>
  <div class="relative partner-card">
    <div class="partner-card__front"></div>
    <div class="partner-card__back">
      <div class="partner-card__button">
        <Icon name="lucide:plus" />
      </div>
      <div class="w-full partner-card__back-text">
        <h2>{{ partner.partner }}</h2>
        <div class="w-full flex flex-row flex-wrap my-4">
          <h5>Services:</h5>
          <p v-for="name in services" :key="name" class="partner-card__back-text-tag">{{ name }}</p>
        </div>
        <div class="w-full flex flex-row mt-4">
          <a
            v-if="partner.website"
            :href="partner.website"
            target="_blank"
            class="mr-2 hover:scale-[1.2] transition-all duration-200 ease-out"
          >
            <span class="partner-card__avatar"><Icon name="lucide:monitor" /></span>
          </a>
          <a
            v-if="partner.phone"
            :href="'tel:' + partner.phone"
            target="_blank"
            class="mr-2 hover:scale-[1.2] transition-all duration-200 ease-out"
          >
            <span class="partner-card__avatar"><Icon name="lucide:phone" /></span>
          </a>
          <a
            v-if="partner.email"
            :href="'mailto:' + partner.email"
            target="_blank"
            class="hover:scale-[1.2] transition-all duration-200 ease-out"
          >
            <span class="partner-card__avatar"><Icon name="lucide:mail" /></span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
@reference "~/assets/css/main.css";

.partner-card {
  height: 225px;
  width: 225px;
  @apply shadow-md overflow-hidden;
  @media (min-width: 48rem) {
    height: 225px;
    width: 225px;
  }
  &__front {
    background-image: v-bind(image);
    background-size: 90% auto;
    transform: translateY(0px);
    @apply bg-no-repeat bg-center h-full w-full transition-all duration-300 ease-in-out;
  }
  &__back {
    background-color: rgba(0, 0, 0, 0.75);
    background-blend-mode: darken;
    transform: translateY(100%);
    @apply h-full w-full absolute top-0 left-0 transition-all duration-300 ease-in-out flex flex-col items-end justify-start;
    .partner-card__button {
      width: 30px;
      height: 30px;
      margin-top: -30px;
      background-color: rgba(230, 230, 230, 0.25);
      border: thin solid rgba(200, 200, 200, 0.25);
      @apply relative transition-all duration-300 ease-in-out cursor-pointer shadow;
      .i-heroicons-plus {
        color: var(--cyan);
        font-size: 22px;
        @apply inline-flex absolute top-[3px] left-[3px];
      }
    }
    &-text {
      color: var(--white);
      @apply p-4;
      h2 {
        font-size: 14px;
        line-height: 16px;
        @apply uppercase tracking-wide;
      }
      h5 {
        font-size: 8px;
        line-height: 10px;
        color: var(--cyan);
        @apply uppercase tracking-wide block mb-1;
      }
      &-tag {
        font-size: 8px;
        line-height: 10px;
        @apply uppercase tracking-wide mb-1 block mr-4;
      }
    }
  }
  &:hover > .partner-card__back {
    transform: translateY(0%) scale(1);
    .partner-card__button {
      transform: translateY(40px);
      opacity: 0;
    }
  }
  &:hover > .partner-card__front {
    filter: blur(5px) grayscale(50%);
    transform: translateY(-20px);
    opacity: 0.5;
  }
}

.partner-card__avatar {
  @apply inline-flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-500;
}
</style>
