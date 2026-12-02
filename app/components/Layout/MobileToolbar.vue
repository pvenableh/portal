<script setup lang="ts">
/**
 * Phone bottom toolbar: glass, safe-area aware, the main sections plus a "More" sheet for the rest (and the theme).
 * Hidden from md up, where the header carries the navigation.
 */
const route = useRoute()
const nav = useNav()
const more = ref(false)
const mode = useColorMode()

const items = computed(() => nav.toolbar)
const moreActive = computed(() => nav.more.some((item) => isActivePath(item.to, route.path)))
const activeIndex = computed(() => {
  const i = items.value.findIndex((item) => isActivePath(item.to, route.path))
  return i === -1 && moreActive.value ? items.value.length : i
})
const { trackEl, setItemRef, thumbStyle } = useSlidingThumb(activeIndex)

watch(() => route.path, () => (more.value = false))

const theme = computed({
  get: () => mode.preference,
  set: (value: string) => (mode.preference = value),
})
</script>

<template>
  <nav
    aria-label="Sections"
    class="glass fixed inset-x-3 bottom-[calc(var(--safe-bottom)+0.75rem)] z-40 mx-auto max-w-md rounded-full md:hidden"
  >
    <div
      ref="trackEl"
      class="relative flex h-[var(--toolbar-h)] items-stretch px-1.5"
    >
      <span
        class="glass-selected-fill pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full transition-[transform,width,opacity] duration-[380ms] ease-[var(--ease-ios)] motion-reduce:transition-none"
        :style="thumbStyle"
        aria-hidden="true"
      />
      <NuxtLink
        v-for="(item, i) in items"
        :key="item.to"
        :ref="setItemRef(i)"
        v-haptic
        :to="item.to"
        class="ios-press relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted"
        :class="{ '!text-foreground': i === activeIndex }"
        :aria-current="i === activeIndex ? 'page' : undefined"
      >
        <Icon :name="`lucide:${item.icon}`" class="size-[22px]" />
        <span class="text-[10px] font-bold tracking-wide">{{ item.short ?? item.label }}</span>
      </NuxtLink>
      <button
        :ref="setItemRef(items.length)"
        v-haptic
        type="button"
        class="ios-press relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted"
        :class="{ '!text-foreground': moreActive }"
        aria-haspopup="dialog"
        @click="more = true"
      >
        <Icon name="lucide:ellipsis" class="size-[22px]" />
        <span class="text-[10px] font-bold tracking-wide">More</span>
      </button>
    </div>
  </nav>

  <AppSheet v-model:open="more" title="More" variant="glass" :detents="[0.62, 0.92]">
    <div class="ios-group">
      <NuxtLink
        v-for="item in nav.more"
        :key="item.to"
        v-haptic
        :to="item.to"
        class="ios-press flex items-center gap-3 px-4 py-3.5"
      >
        <span class="grid size-9 place-items-center rounded-xl bg-brand-aqua/20 text-accent-ink">
          <Icon :name="`lucide:${item.icon}`" class="size-5" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block leading-tight">{{ item.label }}</span>
          <span class="block truncate text-xs text-ink-muted">{{ item.description }}</span>
        </span>
        <Icon name="lucide:chevron-right" class="size-4 text-ink-muted" />
      </NuxtLink>
    </div>
    <div class="mt-5 flex items-center justify-between gap-4">
      <span class="eyebrow text-ink-muted">Appearance</span>
      <AppSegmented
        v-model="theme"
        label="Appearance"
        :options="[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'system', label: 'Auto' },
        ]"
      />
    </div>
  </AppSheet>
</template>
