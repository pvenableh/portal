<script setup lang="ts">
import type { Project } from '#shared/directus/rows'

const props = defineProps<{ project: Project; selected?: boolean }>()

const assetUrl = useAssetUrl()
const impact = computed(() =>
  [
    { label: 'Workforce served', value: props.project.workforce_served },
    { label: 'Businesses served', value: props.project.business_served },
    { label: 'Jobs created', value: props.project.jobs_created },
  ].filter((item) => item.value),
)
const facts = computed(() =>
  [
    { label: 'Investment', value: props.project.total_amount_awarded ? `$${props.project.total_amount_awarded}` : '' },
    { label: 'Investor', value: props.project.investor },
    { label: 'Partners and sponsors', value: props.project.sponsor },
    { label: 'Year awarded', value: props.project.year_awarded },
  ].filter((item) => item.value),
)
</script>

<template>
  <article
    :id="`project-${project.id}`"
    class="card-surface flex scroll-mt-28 flex-col overflow-hidden transition-shadow md:flex-row"
    :class="selected ? 'ring-2 ring-brand-navy dark:ring-brand-aqua' : ''"
  >
    <div class="relative h-48 shrink-0 bg-surface-sunken md:h-auto md:w-64">
      <img
        v-if="project.image"
        :src="assetUrl(project.image, 'medium')"
        :alt="`Photo of ${project.name}`"
        loading="lazy"
        class="size-full"
        :class="project.contain_image ? 'object-contain p-4' : 'object-cover'"
      />
      <Icon v-else name="lucide:landmark" class="absolute inset-0 m-auto size-9 text-ink-muted" />
    </div>
    <div class="grid flex-1 gap-5 p-5 md:grid-cols-2 md:p-6">
      <div>
        <p v-if="project.category" class="eyebrow flex items-center gap-2 text-ink-muted">
          <span
            class="size-2.5 rounded-full"
            :style="{ background: projectColor(project.category) }"
            aria-hidden="true"
          />
          {{ project.category }}
        </p>
        <h2 class="mt-1 text-lg leading-snug font-bold">{{ project.name }}</h2>
        <dl class="mt-3 space-y-1.5 text-sm">
          <div v-for="fact in facts" :key="fact.label">
            <dt class="inline text-ink-muted">{{ fact.label }}:</dt>
            <dd class="inline font-bold">{{ fact.value }}</dd>
          </div>
        </dl>
        <AppButton v-if="project.link" :to="project.link" external class="mt-4">
          Project website
          <Icon name="lucide:arrow-up-right" />
        </AppButton>
      </div>
      <div class="text-sm">
        <p v-if="project.description" class="text-ink-muted">{{ project.description }}</p>
        <template v-if="impact.length">
          <h3 class="eyebrow mt-4 mb-1 text-accent-ink">Impact</h3>
          <ul class="space-y-1">
            <li v-for="item in impact" :key="item.label">
              {{ item.label }}:
              <strong>{{ item.value }}</strong>
            </li>
          </ul>
        </template>
      </div>
    </div>
  </article>
</template>
