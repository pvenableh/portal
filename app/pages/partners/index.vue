<script setup lang="ts">
import type { Partner } from '#shared/directus/schema'

const route = useRoute()
const { data: partners } = await useFetch<Partner[]>('/api/partners', { default: () => [] })
</script>

<template>
  <div class="relative mb-24 flex flex-col items-center justify-center partners">
    <BlocksPageHeader v-if="route.name" :path="String(route.name)"></BlocksPageHeader>

    <PartnersSlider
      category="Economic Developer"
      :partners="partners"
      title="Investment / Development"
      subtitle="Community & Economic Development Organizations"
      label="Economic Development Agencies"
    />
    <PartnersSlider
      category="Chamber"
      :partners="partners"
      title="Business Growth"
      subtitle="Chambers of Commerce / Business Development Organizations"
      label="Chambers of Commerce"
    />
    <PartnersSlider
      category="Planner"
      :partners="partners"
      title="Statistics & Planning"
      subtitle="County Planners"
      label="Planners Organizations"
    />
    <PartnersSlider
      category="Tourism"
      :partners="partners"
      title="Entertainment"
      subtitle="Tourism Organizations"
      label="Tourism Organizations"
    />
    <PartnersSlider
      category="Workforce"
      :partners="partners"
      title="Workforce Development"
      subtitle="Workforce Development Organizations"
      label="Workforce Development Organizations"
    />
    <PartnersSlider
      category="Start Up Assistance"
      :partners="partners"
      title="Get Started"
      subtitle="Incubators / Start Up Assistance / CCE / Young Professional Organizations"
      label="Entrepreneurial Organizations"
    />
  </div>
</template>
