<script setup>
const props = defineProps({
  project: {
    type: Object,
    default: null,
  },
})
const image = ref('')
if (props.project.image) {
  image.value =
    'url(https://manage.so-tier.com/assets/' +
    props.project.image +
    '?key=medium)'
}
</script>
<template>
  <div class="project-card">
    <div class="project-card__header">
      <h2 class="font-bold">{{ project.name }}</h2>
      <p class="project-card__header-category">{{ project.category }}</p>
      <h3>Investment</h3>
      <p>${{ project.total_amount_awarded }}</p>
    </div>
    <div class="project-card__stats">
      <h3>Investor</h3>
      <p class="mb-6">{{ project.investor }}</p>
      <h3>Partners/Sponsors</h3>
      <p class="mb-6">{{ project.sponsor }}</p>
      <h3>Year Awarded</h3>
      <p>{{ project.year_awarded }}</p>
    </div>
    <div class="project-card__description">
      <p>{{ project.description }}</p>
      <h4
        v-if="
          project.workforce_served ||
          project.businesses_served ||
          project.jobs_created
        "
      >
        Impact:
      </h4>
      <h5 v-if="project.workforce_served">
        Workforce Served:
        <span class="">{{ project.workforce_served }}</span>
      </h5>
      <h5 v-if="project.businesses_served">
        Businesses Served:
        <span class="">{{ project.businesses_served }}</span>
      </h5>
      <h5 v-if="project.jobs_created">
        Jobs Created: <span class="">{{ project.jobs_created }}</span>
      </h5>
    </div>
  </div>
</template>
<style scoped>
.project-card {
  max-width: 1024px;
  @apply flex flex-col md:flex-row w-full shadow-lg justify-between mb-12 rounded overflow-hidden;

  @media (min-width: theme('screens.md')) {
    height: 250px;
  }
  h3 {
    line-height: 1.2em;
    border-bottom: thin solid var(--cyan2);
    @apply font-bold inline-block w-auto mb-3 tracking-wide;
  }
  p {
    line-height: 1.2em;
    color: var(--cyan2);
    @apply font-bold;
  }
  &__header {
    background-color: rgba(0, 0, 0, 0.75);
    background-blend-mode: darken;
    background-image: v-bind(image);
    color: var(--white);
    width: 100%;
    @apply bg-cover bg-no-repeat bg-center uppercase flex items-center justify-center flex-col text-center p-6;
    @media (min-width: theme('screens.md')) {
      width: 250px;
    }
    h2 {
      line-height: 1.1em;
      border-bottom: 4px solid var(--white);
      font-size: 18px;
      @apply pb-3 mb-3 font-bold;
    }
    &-category {
      font-size: 10px;
      @apply mb-6;
    }
    h3 {
      border-bottom: 1px solid var(--white);
    }
  }
  &__stats {
    @apply uppercase text-center flex flex-col justify-center p-2;
    h3 {
      color: var(--cyan2);
    }
    p {
      color: var(--navy);
    }
  }
  &__description {
    @apply flex flex-col justify-center p-2;
    p {
      max-width: 300px;
      color: var(--navy);
      font-size: 12px;
    }
    h4 {
      color: var(--grey);
      @apply tracking-wide font-bold uppercase mt-4;
    }
    h5 {
      @apply tracking-wide font-bold uppercase;
      span {
        color: var(--cyan2);
        @apply tracking-wide font-bold uppercase;
      }
    }
  }
}
</style>
