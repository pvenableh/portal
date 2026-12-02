<script setup lang="ts">
import type { ServiceSummary } from '#shared/search'

/**
 * PartnersNeedPicker: the 14 services as toggle chips ("I'm looking for…"). Each is a real button with `aria-pressed`,
 * so it works by keyboard and screen reader. Shows how many partners offer each; the staff-written `need` line of the
 * selected service(s) appears under the chips.
 */
defineProps<{ services: ServiceSummary[]; selected: string[] }>()
const emit = defineEmits<{ toggle: [slug: string]; clear: [] }>()
const label = useId()
</script>

<template>
  <div>
    <div class="mb-3 flex items-center justify-between gap-4">
      <h2 :id="label" class="eyebrow text-accent-ink">I’m looking for…</h2>
      <button
        v-if="selected.length"
        type="button"
        class="rounded-full px-3 py-2 text-sm font-bold text-ink-muted hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
        @click="emit('clear')"
      >
        Clear
      </button>
    </div>
    <ul class="flex flex-wrap gap-2" :aria-labelledby="label">
      <li v-for="s in services" :key="s.id">
        <button
          v-haptic
          type="button"
          :aria-pressed="selected.includes(s.slug)"
          class="ios-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-left text-sm ring-1 transition-colors duration-[var(--duration-fast)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
          :class="
            selected.includes(s.slug)
              ? 'bg-brand-navy font-bold text-white ring-brand-navy dark:bg-brand-aqua dark:text-brand-navy dark:ring-brand-aqua'
              : 'bg-surface-raised text-foreground ring-border hover:ring-foreground/40'
          "
          @click="emit('toggle', s.slug)"
        >
          <Icon
            :name="selected.includes(s.slug) ? 'lucide:check' : 'lucide:plus'"
            class="size-4 shrink-0"
            aria-hidden="true"
          />
          {{ s.name }}
          <span class="text-xs tabular-nums opacity-70">{{ s.partnerCount }}</span>
        </button>
      </li>
    </ul>
    <div class="mt-4 space-y-1" aria-live="polite">
      <p
        v-for="s in services.filter((x) => selected.includes(x.slug) && (x.need || x.description))"
        :key="s.id"
        class="text-sm text-ink-muted"
      >
        <span class="font-bold text-ink">{{ s.name }}:</span>
        {{ s.need || s.description }}
      </p>
    </div>
  </div>
</template>
