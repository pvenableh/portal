<script setup>
const route = useRoute()
const { readItems } = useDirectusItems();
const properties = await readItems('development_opportunities', {
  fields: ['*, images.directus_files_id, counties.counties_id.county, partners.partners_id.partner'], 
  filter: {
    status: {
      _eq: 'published',
    },
  },
})


// const { data: properties } = await useAsyncData('properties', () => {
//   return $directus.request(
//     $readItems('development_opportunities', {
//       fields: [
//         '*, images.directus_files_id, counties.counties_id.county, partners.partners_id.partner',
//       ],
//       filter: {
//         status: {
//           _eq: 'published',
//         },
//       },
//       // sort: ['-publish_date']
//     })
//   )
// })

const forSale = computed(() => {
  return properties.value.filter((item) => {
    return item.type === 'Property for Sale'
  })
})
const business = computed(() => {
  return properties.value.filter((item) => {
    return item.type === 'Business'
  })
})
const realEstate = computed(() => {
  return properties.value.filter((item) => {
    return item.type === 'Real Estate Development'
  })
})
</script>

<template>
  <div class="investments relative mb-24 flex flex-col items-center justify-center">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <!-- <h1 class="my-20">Investment Opportunities</h1>
    <IconsNewYorkState /> -->
    <!-- <div
      class="investments__intro flex flex-col items-center justify-center md:flex-row"
    >
      <h3 class="font-bold uppercase">
        {{ forSale.length }} 
        <span class="green-txt">Properties for Sale</span>
      </h3>
      <h3 class="mx-4 font-bold uppercase">
        {{ realEstate.length }}
        <span class="green-txt">Real Estate Development</span>
      </h3>
      <h3 class="font-bold uppercase">
        {{ business.length }} 
        <span class="green-txt">Business</span>
      </h3>
    </div> -->
    <!-- <h5 class="mt-20 uppercase tracking-wide px-8">
      <span class="font-bold">Why invest</span> in the Southern Tier Region.
    </h5>

    <IconsPulseIcon class="my-12" />
    <p class="mb-12 max-w-4xl px-4">
      The Southern Tier Region is the perfect place to grow, expand, and invest
      for it has It is perfectly located, easily accessible to big markets, it
      has a thriving urban core, and a strong workforce. By choosing to invest
      in the region, this will allow you to grow your business given the many
      site-ready properties, with plenty of land to expand, and offering a great
      work/life balance that will make it easy to retain and recruit your
      workforce.
    </p> -->

    <div class="flex flex-col items-center justify-center my-20">
      <CardsPropertyCard v-for="(property, index) in properties" :key="index" :property="property" />
    </div>
  </div>
</template>
<style>
.investments {
  h1 {
    font-size: 5vw;
    color: var(--navy);
    @apply relative uppercase tracking-wider;

    @media (min-width: theme('screens.xl')) {
      font-size: 64px;
    }
  }

  h1::after {
    content: '';
    width: 70%;
    height: 2px;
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

  .new-york-state {
    right: 10%;
    z-index: 0;
    margin-top: -110px;
    @apply absolute;

    @media (min-width: theme('screens.md')) {
      margin-top: -40px;
    }

    svg {
      height: auto;
      width: 160px;

      @media (min-width: theme('screens.md')) {
        width: 280px;
      }
    }
  }

  &__intro {
    z-index: 10;

    h3 {
      font-size: 14px;
      @apply tracking-wider;
    }
  }
}
</style>
