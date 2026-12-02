<script setup lang="ts">
import type { Project } from '#shared/directus/schema'

const props = defineProps<{ project: Project }>()

const assetUrl = useAssetUrl()
const hasDescriptionSection = computed(
  () =>
    props.project.description ||
    props.project.workforce_served ||
    props.project.business_served ||
    props.project.jobs_created,
)
const image = computed(() => (props.project.image ? `url(${assetUrl(props.project.image, 'medium')})` : ''))
</script>
<template>
  <div class="project-card" :class="hasDescriptionSection ? 'justify-between' : 'justify-start'">
    <div class="project-card__header" :class="project.contain_image ? 'bg-contain' : 'bg-cover'"></div>
    <div class="project-card__stats" :class="hasDescriptionSection ? '' : 'md:ml-5'">
      <h2 class="font-bold">{{ project.name }}</h2>
      <p v-if="project.category" class="project-card__header-category">{{ project.category }}</p>
      <h3 v-if="project.total_amount_awarded">
        <span class="label">Investment:</span>
        ${{ project.total_amount_awarded }}
      </h3>

      <h3 v-if="project.investor">
        <span class="label">Investor:</span>
        {{ project.investor }}
      </h3>
      <h3 v-if="project.sponsor">
        <span class="label">Partners/Sponsors:</span>
        {{ project.sponsor }}
      </h3>

      <h3>
        <span class="label">Year Awarded:</span>
        {{ project.year_awarded }}
      </h3>
    </div>
    <div class="project-card__description">
      <p>{{ project.description }}</p>
      <h4 v-if="project.workforce_served || project.business_served || project.jobs_created">Impact</h4>
      <h5 v-if="project.workforce_served">
        Workforce Served:
        <span class="">{{ project.workforce_served }}</span>
      </h5>
      <h5 v-if="project.business_served">
        Businesses Served:
        <span class="">{{ project.business_served }}</span>
      </h5>
      <h5 v-if="project.jobs_created">
        Jobs Created:
        <span class="">{{ project.jobs_created }}</span>
      </h5>
    </div>
  </div>
</template>
<style scoped>
@reference "~/assets/css/main.css";

.project-card {
  max-width: 375px;
  @apply flex flex-col md:flex-row w-full shadow-lg mb-12 rounded overflow-hidden;

  @media (min-width: 48rem) {
    height: 250px;
    max-width: 1024px;
  }

  h3 {
    line-height: 1.2em;
    /* border-bottom: thin solid var(--cyan2); */
    @apply font-bold inline-block w-auto mb-3 tracking-wide;
  }

  p {
    line-height: 1.2em;
    color: var(--cyan2);
    @apply font-bold;
  }

  &__header {
    /* background-color: rgba(0, 0, 0, 0.75);
    background-blend-mode: darken; */
    background-image: v-bind(image);
    color: var(--white);
    width: 100%;
    height: 250px;
    @apply bg-no-repeat bg-center uppercase flex items-center justify-center flex-col text-center p-6;

    @media (min-width: 48rem) {
      width: 295px;
    }

    h2 {
      line-height: 1.1em;

      font-size: 16px;
      @apply pb-3 mb-3 font-bold;
    }

    &-category {
      font-size: 10px;
      @apply mb-6;
    }

    h3 {
      /* border-bottom: 1px solid var(--white); */
    }
  }

  &__stats {
    width: 375px;
    @apply uppercase flex flex-col justify-center p-2;

    h3 {
      font-size: 13px;
    }

    .label {
      @apply opacity-50;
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
        color: var(--cyan);
        @apply tracking-wide font-bold uppercase;
      }
    }
  }
}
</style>
