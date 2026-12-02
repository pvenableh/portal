<script setup lang="ts">
/**
 * The list half of the Discover map: one row per place, in step with the map. Used in the desktop side panel and in the
 * phone bottom sheet. Selecting a row opens that place on the map; `more` asks for the next page.
 */
import type { Asset } from '#shared/directus/rows'

defineProps<{ items: Asset[]; selectedId: number | null; total: number; syncing: boolean }>()
defineEmits<{ select: [id: number]; more: [] }>()
const colorOf = categoryColor
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <p class="px-4 pt-3 pb-2 text-sm text-ink-muted" aria-live="polite">
      <span class="font-bold text-ink">{{ total }}</span>
      {{ total === 1 ? 'place' : 'places' }}{{ syncing ? ' in this map view' : '' }}
    </p>
    <ul v-if="items.length" class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
      <li v-for="item in items" :key="item.id" :data-place="item.id">
        <button
          type="button"
          class="ios-press flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.06]"
          :class="selectedId === item.id ? 'bg-foreground/[0.07]' : ''"
          :aria-current="selectedId === item.id ? 'true' : undefined"
          @click="$emit('select', item.id)"
        >
          <span
            class="mt-1.5 size-3 shrink-0 rounded-full ring-2 ring-white dark:ring-brand-navy"
            :style="{ background: colorOf(item.category) }"
            aria-hidden="true"
          />
          <span class="min-w-0">
            <span class="block font-bold leading-snug">{{ item.name }}</span>
            <span class="block text-sm text-ink-muted">
              {{ item.category }}
              <template v-if="item.city">· {{ item.city }}</template>
            </span>
          </span>
        </button>
      </li>
      <li v-if="total > items.length" class="px-4 pt-3">
        <AppButton class="w-full" @click="$emit('more')">Show more ({{ total - items.length }} left)</AppButton>
      </li>
    </ul>
    <AppEmpty
      v-else
      icon="map-pin-off"
      title="Nothing here"
      description="No places match in this part of the map. Zoom out, or change the filters."
    />
  </div>
</template>
