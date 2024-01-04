<script setup>
const { $directus, $readItems } = useNuxtApp()
const {
  data: assets,
  pending,
  error,
} = await useAsyncData('assets', () => {
  return $directus.request(
    $readItems('assets', {
      fields: ['*'],
      filter: {
        status: {
          _eq: 'published',
        },
      },
      limit: 1000,
    })
  )
})

const assetTotals = computed(() => {
  const counts = assets.value.reduce((accumulator, item) => {
    accumulator[item.category] = (accumulator[item.category] || 0) + 1
    return accumulator
  }, {})

  return Object.keys(counts).map((category) => ({
    category,
    count: counts[category],
  }))
})

const universityData = computed(() => {
  return assets.value.filter((item) => item.category === 'University / College')
})

function pluralizeCategory(category) {
  const irregulars = {
    'Museum / Library / Cultural Center':
      'Museums / Libraries / Cultural Centers',
    'University / College': 'Universities / Colleges',
    Caves: 'Caves',
    'Craft Beverages': 'Craft Beverages',
    'Ski Resort': 'Ski Resorts',
    'Arts & Entertainment': 'Arts & Entertainment',
    Racing: 'Race Tracks',
    Golf: 'Golf Courses',
  }

  if (irregulars[category]) {
    return irregulars[category]
  }
  if (
    category.endsWith('x') ||
    category.endsWith('ch') ||
    category.endsWith('sh')
  ) {
    return `${category}es`
  }
  if (category.endsWith('s')) {
    return `${category}`
  } else if (category.endsWith('y')) {
    return `${category.substring(0, category.length - 1)}ies`
  } else {
    return `${category}s`
  }
}
</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center assets">
    <BlocksPageHeader page="discover"></BlocksPageHeader>
    <div class="flex flex-col assets__stats">
      <h3 v-for="(total, index) in assetTotals" :key="index" class="uppercase">
        <span class="font-bold">{{ total.count }}</span>
        {{ pluralizeCategory(total.category) }}:
      </h3>
    </div>
    <div class="w-full flex flex-col justify-center items-center">
      <BlocksPageHeadingOne title="Elevate Your Mind" class="w-full mb-6" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" /> Academic / Higher Education
      </h2>
      <h5 class="page__heading-three mb-12">
        Total of
        <span class="font-bold">{{ universityData.length }}</span> Universities
        &amp; Colleges
      </h5>
      <div
        class="w-full flex flex-row flex-wrap gap-8 justify-center items-center max-w-7xl"
      >
        <div
          v-for="(item, index) in universityData"
          :key="index"
          class="flex items-center justify-center"
        >
          <div
            class="flex flex-col items-center justify-center university-card"
          >
            <div class="university-card__image">
              <img
                v-if="item.image"
                :src="item.image"
                :alt="item.title"
                class="w-full h-full object-cover"
              />
              <UIcon
                v-else
                name="i-fa-university"
                class="university-card__icon"
              />
            </div>
            <h4 class="uppercase text-center university-card__title">
              {{ item.name }}
            </h4>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style>
.assets {
  &__stats {
    background-image: url(https://manage.so-tier.com/assets/387825b1-f1d4-41d9-aca5-66eff7a8da61?key=large);
    background-color: rgba(255, 255, 255, 0.65);
    background-blend-mode: darken;
    @apply flex flex-row flex-wrap justify-center items-center mb-12 bg-cover bg-center bg-no-repeat lg:bg-fixed;
    h3 {
      @apply uppercase;
    }
  }
}
.university-card {
  max-width: 175px;
  &__image {
    background-color: var(--lightGrey);
    width: 175px;
    height: 175px;
    @apply flex items-center justify-center mb-2;
  }
  &__icon {
    font-size: 32px;
    color: var(--white);
  }
  &__title {
    font-size: 9px;
    line-height: 10px;
  }
}
</style>
