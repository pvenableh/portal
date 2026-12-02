<script setup lang="ts">
import type { Project } from '#shared/directus/rows'
import type { NextStepAction } from '~/components/app/AppNextStep.vue'

const { data: projects } = await useFetch<Project[]>('/api/projects', { query: { limit: 3 }, default: () => [] })

const actions: NextStepAction[] = [
  { label: 'Find a partner', to: '/partners', variant: 'brand' },
  { label: 'Promote my business', to: '/manage', variant: 'outline' },
]

// The site's title template has no %s, which would swallow the page title: this page sets its own whole.
useHead({ titleTemplate: '%s' })
useSeoMeta({
  title: 'SO-TIER | Explore, relocate and grow in the Southern Tier',
  description:
    'The official gateway to the Southern Tier of New York: discover the region, find sites and partners, see public investments and events across eight counties.',
  ogTitle: 'SO-TIER: the Southern Tier regional portal',
  ogDescription: 'Discover the region, relocate, grow your business or promote it. Eight counties, one region.',
})
</script>

<template>
  <div class="flex flex-col items-stretch gap-16 pb-8 md:gap-24">
    <HomeHero />
    <HomeTiles />
    <HomeRegion />

    <section
      class="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 md:px-8"
      aria-label="The regional map"
    >
      <p class="eyebrow text-accent-ink">Accessible: location is everything</p>
      <IconsRegionalMap class="home-map" />
    </section>

    <section v-if="projects.length" class="mx-auto w-full max-w-6xl px-4 md:px-8" aria-labelledby="home-investments">
      <p class="eyebrow text-accent-ink">Impactful, completed projects</p>
      <h2 id="home-investments" class="mt-2 mb-6 font-regular text-2xl leading-tight md:text-4xl">See growth</h2>
      <div class="flex flex-col items-center gap-4">
        <ProjectsProjectCard v-for="project in projects" :key="project.id" :project="project" />
      </div>
      <p class="mt-6 text-center">
        <NuxtLink
          to="/public-investments"
          class="inline-flex items-center gap-1 text-sm font-bold tracking-wide uppercase hover:underline"
        >
          View public investments
          <Icon name="lucide:arrow-right" class="size-4" aria-hidden="true" />
        </NuxtLink>
      </p>
    </section>

    <HousingCallout />

    <AppNextStep
      title="Not sure where to start?"
      description="Tell us what you’re trying to do and we’ll point you to the right partner, or create an account to promote your own business, events and stories."
      :actions="actions"
    />
  </div>
</template>

<style>
.home-map svg {
  width: 100%;
  height: auto;
  max-width: 1000px;
  filter: drop-shadow(4px 4px 5px rgba(0, 0, 0, 0.05));
}
</style>
