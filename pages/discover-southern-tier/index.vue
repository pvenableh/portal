<script setup>
const route = useRoute()
const { readItems } = useDirectusItems();
const assets = await readItems('assets', {
  fields: ['*'],
  filter: {
    status: {
      _eq: 'published',
    },
  },
  limit: 1000,
})

const assetTotals = computed(() => {
  const counts = assets.reduce((accumulator, item) => {
    accumulator[item.category] = (accumulator[item.category] || 0) + 1
    return accumulator
  }, {})

  return Object.keys(counts).map((category) => ({
    category,
    count: counts[category],
  }))
})

const universityData = computed(() => {
  return assets.filter((item) => item.category === 'University / College')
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
const locations = computed(() => {
  return assets.filter(
    (item) => item.location && item.location.coordinates
  )
})

const colors = ref([
  {
    color: '#12efff',
    category: 'Medical Facility'
  },
  {
    color: '#7a524b',
    category: 'Airports',
  },
  {
    color: '#04d13b;',
    category: 'Parks / Campgrounds / Trails',
  },
  {
    color: '#1bfa9b',
    category: 'University / College',
  },
  {
    color: '#147530',
    category: 'Golf',
  },
  {
    color: '#003870;',
    category: 'Carousel',
  },
  {
    color: '#ffe712;',
    category: 'Museum / Library / Cultural Center',
  },
  {
    color: '#80695b;',
    category: 'Caves',
  },
  {
    color: '#a6850f;',
    category: 'Craft Beverages',
  },
  {
    color: '#ba5543;',
    category: 'Ski Resort',
  },
  {
    color: '#8505fc;',
    category: 'Arts & Entertainment',
  },
  {
    color: '#ffa812;',
    category: 'Racing',
  },
  {
    color: '#00bfff;',
    category: 'Family Fun / Amusement',
  },
  {
    color: ' #fa3d1b;',
    category: 'Outdoor Fun & Sports',
  },
  {
    color: '#de1cfc;',
    category: 'Indoor Fun & Sports',
  },
  {
    color: '#a66435;',
    category: 'Fairgrounds',
  },
])


</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center assets">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Discover" class="" />
      <div class="w-full min-h-[400px]">
        <client-only>
          <MapAssets :items="locations" :colors="colors" collection="Assets" />
        </client-only>
      </div>
    </div>
    <div class="w-full flex flex-col assets__stats">
      <h2 class="w-full cyan-txt uppercase tracking-wider font-bold">
        So-tier has
      </h2>
      <div class="">
        <h3 v-for="(total, index) in assetTotals" :key="index" class="uppercase tracking-wide font-bold">
          <span class="font-bold">{{ total.count }}</span>
          {{ pluralizeCategory(total.category) }}
        </h3>
      </div>
    </div>
    <div class="flex flex-col items-center justify-center assets__callout-zen py-32 my-20">
      <BlocksPageHeadingOne title="Find your Zen" color="var(--white)" class="w-full mb-6" :shadow="true" />
      <h5 class="mb-12 text-white">
        The Southern Tier has over 150 waterfalls and 6,000 sq miles of state
        lands & forests
      </h5>
    </div>
    <div class="w-auto mx-auto flex-col justify-center items-center my-20">
      <BlocksPageHeadingOne title="Elevate Your Mind" class="w-auto mx-auto mb-6 text-center" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" /> Academic / Higher Education
      </h2>
      <h5 class="page__heading-three mb-12">
        Total of
        <span class="font-bold">{{ universityData.length }}</span> Universities
        &amp; Colleges
      </h5>
      <div class="w-full flex items-center justify-center">
        <div class="w-full flex flex-row flex-wrap gap-8 justify-center items-center max-w-7xl">
          <div v-for="(item, index) in universityData" :key="index" class="flex items-center justify-center">
            <div class="flex flex-col items-center justify-center university-card">
              <div class="university-card__image">
                <img v-if="item.image" :src="'https://manage.so-tier.com/assets/' +
      item.image +
      '?key=medium'
      " :alt="item.title" class="w-full h-full object-cover" />
                <UIcon v-else name="i-fa-university" class="university-card__icon" />
              </div>
              <h4 class="uppercase text-center university-card__title">
                {{ item.name }}
              </h4>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style>
.assets {
  &__stats {
    /* background-image: url(https://manage.so-tier.com/assets/387825b1-f1d4-41d9-aca5-66eff7a8da61?key=large);
    background-color: rgba(255, 255, 255, 0.65);
    background-blend-mode: darken; */
    @apply flex flex-col flex-wrap justify-center items-center my-20;

    h2 {
      width: 100%;
      font-size: 54px;
      @apply text-left mb-8 leading-10 md:leading-4;

      @media (min-width: theme('screens.md')) {
        width: 900px;
      }

      @media (min-width: theme('screens.xl')) {
        width: 1020px;
      }
    }

    div {
      width: 100%;
      @apply flex flex-row flex-wrap justify-start items-center;

      @media (min-width: theme('screens.md')) {
        width: 900px;
      }

      @media (min-width: theme('screens.xl')) {
        width: 1020px;
      }

      h3 {
        font-size: 13px;
        border-right: 2px solid var(--cyan2);
        @apply uppercase mr-6 pr-6 mb-6;

        @media (min-width: theme('screens.md')) {
          font-size: 22px;
        }

        span {
          background: var(--cyan2);
          @apply p-2;
        }

        &:last-of-type {
          border-right: none;
        }
      }
    }
  }

  &__callout-zen {
    background-image: url(https://manage.so-tier.com/assets/9cc0f31c-22d5-4d86-b10e-9f697ad4ccb1?key=large);
    background-color: rgba(255, 255, 255, 0.65);
    background-blend-mode: darken;
    box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.85);
    @apply w-full flex flex-col items-center justify-center mb-12 bg-cover bg-center bg-no-repeat lg:bg-fixed;

    h2 {
      @apply text-white;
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
