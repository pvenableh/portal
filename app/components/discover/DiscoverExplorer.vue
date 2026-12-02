<script setup lang="ts">
/**
 * DiscoverExplorer: "I want to discover the region". Category chips, county and text filters, the clustered map and a
 * list that stay in step. Filters live in the URL (?category=&county=&q=&place=), so a link or a reload keeps them.
 *
 * Desktop: list on the left, map on the right. Phone: the map, and a "List" button that opens the list in a bottom
 * sheet. Picking a place (from either) flies the map there and opens its card. Without a Mapbox token the map is left
 * out and the list takes the page.
 */
import type { Asset } from '#shared/directus/rows'

const props = defineProps<{ assets: Asset[] }>()

const hasMap = !!useRuntimeConfig().public.mapbox?.accessToken
const category = useQueryParam('category')
const county = useQueryParam('county')
const q = useQueryParam('q')
const placeParam = useQueryParam('place')

const search = ref(q.value)
watchDebounced(search, (value) => (q.value = value.trim()), { debounce: 300 })
watch(q, (value) => {
  if (value !== search.value.trim()) search.value = value
})

const located = computed(() => props.assets.filter((item) => item.location?.coordinates))
const counties = computed(() => countyNames(located.value))
const filters = computed(() => ({ category: category.value, county: county.value, q: q.value }))
const matching = computed(() => filterPlaces(located.value, filters.value))
const chips = computed(() => categoryCounts(filterPlaces(located.value, filters.value, { ignoreCategory: true })))
const active = computed(() => !!(category.value || county.value || q.value))

const selectedId = computed<number | null>({
  get: () => (placeParam.value ? Number(placeParam.value) || null : null),
  set: (id) => (placeParam.value = id ? String(id) : ''),
})
const selected = computed(() => located.value.find((item) => item.id === selectedId.value) ?? null)
// If the filters hide the open place, close it rather than leave a card for something that is not on the map.
watch(matching, (list) => {
  if (selectedId.value && !list.some((item) => item.id === selectedId.value)) selectedId.value = null
})

// The list follows the map: while the map is up it lists what is in view. Without one it lists everything that matches.
const inView = ref<Set<number> | null>(null)
const syncing = computed(() => hasMap && inView.value !== null && inView.value.size < matching.value.length)
const synced = computed(() => {
  const ids = inView.value
  const list = hasMap && ids ? matching.value.filter((item) => ids.has(item.id)) : matching.value
  return [...list].sort((a, b) => a.name.localeCompare(b.name))
})
function onInView(ids: number[]) {
  inView.value = new Set(ids)
}

const PAGE = 40
const shown = ref(PAGE)
watch([matching, inView], () => (shown.value = PAGE))
const listItems = computed(() => synced.value.slice(0, shown.value))

const sheet = ref(false)
function pick(id: number) {
  selectedId.value = id
  sheet.value = false
}
// A dot clicked on the map: bring its row into view in the list.
watch(selectedId, async (id) => {
  if (!id) return
  const index = synced.value.findIndex((item) => item.id === id)
  if (index >= shown.value) shown.value = index + 1
  await nextTick()
  document.querySelector(`[data-place="${id}"]`)?.scrollIntoView({ block: 'nearest' })
})

function clear() {
  category.value = ''
  county.value = ''
  q.value = ''
  search.value = ''
}

const showMap = ref(false)
onMounted(() => {
  // Mapbox is the heavy part of the page: let the text, chips and list paint first.
  const run = () => (showMap.value = true)
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 800 })
  else setTimeout(run, 200)
})

const directions = (item: Asset) =>
  `https://www.google.com/maps/dir/?api=1&destination=${item.location!.coordinates[1]},${item.location!.coordinates[0]}`
</script>

<template>
  <section aria-labelledby="explore-heading" class="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
    <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="eyebrow text-accent-ink">The map</p>
        <h2 id="explore-heading" class="font-regular text-2xl md:text-4xl">Find something to do</h2>
      </div>
      <AppButton v-if="active" variant="ghost" @click="clear">
        <Icon name="lucide:x" />
        Clear filters
      </AppButton>
    </div>

    <div class="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
      <label class="glass-field flex min-h-11 flex-1 items-center gap-2 px-3">
        <Icon name="lucide:search" class="size-4 text-ink-muted" />
        <span class="sr-only">Search places</span>
        <input
          v-model="search"
          type="search"
          inputmode="search"
          placeholder="Search by name or town"
          class="min-w-0 flex-1 bg-transparent py-2 outline-none"
        />
      </label>
      <label class="glass-field flex min-h-11 items-center gap-2 px-3 md:w-60">
        <span class="sr-only">County</span>
        <Icon name="lucide:map-pinned" class="size-4 text-ink-muted" />
        <select v-model="county" class="min-w-0 flex-1 bg-transparent py-2 outline-none">
          <option value="">All eight counties</option>
          <option v-for="name in counties" :key="name" :value="name">{{ name }} County</option>
        </select>
      </label>
    </div>

    <div
      class="-mx-4 mb-5 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
      role="group"
      aria-label="Categories"
    >
      <button
        type="button"
        class="ios-press shrink-0 snap-start rounded-full px-4 py-2 text-sm font-bold"
        :class="
          !category
            ? 'bg-brand-navy text-white dark:bg-brand-aqua dark:text-brand-navy'
            : 'bg-foreground/[0.07] hover:bg-foreground/[0.12]'
        "
        :aria-pressed="!category"
        @click="category = ''"
      >
        All
      </button>
      <button
        v-for="chip in chips"
        :key="chip.category"
        type="button"
        class="ios-press inline-flex shrink-0 snap-start items-center gap-2 rounded-full px-4 py-2 text-sm"
        :class="
          category === chip.category
            ? 'bg-brand-navy font-bold text-white dark:bg-brand-aqua dark:text-brand-navy'
            : 'bg-foreground/[0.07] hover:bg-foreground/[0.12]'
        "
        :aria-pressed="category === chip.category"
        @click="category = category === chip.category ? '' : chip.category"
      >
        <span class="size-2.5 rounded-full" :style="{ background: categoryColor(chip.category) }" aria-hidden="true" />
        {{ chip.category }}
        <span class="opacity-70">{{ chip.count }}</span>
      </button>
    </div>

    <div class="gap-4" :class="hasMap ? 'lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]' : ''">
      <aside
        class="card-surface min-h-0 flex-col overflow-hidden lg:h-[min(72svh,720px)]"
        :class="hasMap ? 'hidden lg:flex' : 'flex max-h-[70svh]'"
        aria-label="Places"
      >
        <DiscoverList
          :items="listItems"
          :selected-id="selectedId"
          :total="synced.length"
          :syncing="syncing"
          @select="selectedId = $event"
          @more="shown += PAGE"
        />
      </aside>

      <div
        v-if="hasMap"
        class="relative h-[64svh] min-h-[26rem] overflow-hidden rounded-[var(--radius-panel)] bg-surface-sunken lg:h-[min(72svh,720px)]"
      >
        <ClientOnly>
          <LazyMapAssets
            v-if="showMap"
            v-model:selected="selectedId"
            :items="matching"
            :colors="DISCOVER_COLORS"
            :fit="active"
            @in-view="onInView"
          />
          <template #fallback><span /></template>
        </ClientOnly>
        <div v-if="!showMap" class="absolute inset-0 grid place-items-center text-sm text-ink-muted">
          <span class="flex items-center gap-2">
            <Icon name="lucide:map" />
            Loading the map…
          </span>
        </div>

        <button
          type="button"
          class="glass-surface ios-press absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 font-bold lg:hidden"
          :class="selected ? 'hidden' : ''"
          @click="sheet = true"
        >
          <Icon name="lucide:list" />
          List · {{ synced.length }}
        </button>

        <div
          v-if="selected"
          class="card-surface absolute right-3 bottom-3 left-3 p-4 md:right-auto md:w-96"
          role="dialog"
          aria-label="Selected place"
        >
          <button
            type="button"
            class="absolute top-2 right-2 grid size-9 place-items-center rounded-full hover:bg-foreground/10"
            aria-label="Close"
            @click="selectedId = null"
          >
            <Icon name="lucide:x" />
          </button>
          <p class="flex items-center gap-2 pr-8 text-xs font-bold tracking-wide uppercase text-ink-muted">
            <span
              class="size-2.5 rounded-full"
              :style="{ background: categoryColor(selected.category) }"
              aria-hidden="true"
            />
            {{ selected.category }}
          </p>
          <h3 class="mt-1 pr-8 text-lg leading-snug font-bold">{{ selected.name }}</h3>
          <p v-if="placeAddress(selected)" class="mt-1 text-sm text-ink-muted">{{ placeAddress(selected) }}</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <AppButton v-if="selected.website" :to="normalizeUrl(selected.website)" external variant="brand">
              <Icon name="lucide:globe" />
              Website
            </AppButton>
            <AppButton :to="directions(selected)" external>
              <Icon name="lucide:navigation" />
              Directions
            </AppButton>
          </div>
        </div>
      </div>
    </div>

    <AppSheet v-model:open="sheet" title="Places on the map" :detents="[0.55, 0.92]">
      <div class="flex h-full min-h-0 flex-col">
        <DiscoverList
          :items="listItems"
          :selected-id="selectedId"
          :total="synced.length"
          :syncing="syncing"
          @select="pick"
          @more="shown += PAGE"
        />
      </div>
    </AppSheet>
  </section>
</template>
