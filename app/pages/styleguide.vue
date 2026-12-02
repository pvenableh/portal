<script setup lang="ts">
// Hidden kit page (not in the navigation, noindex): every token, material and App* wrapper, each shown in light and dark
// side by side (a `.dark` wrapper re-themes its subtree because the tokens hang off that class).
useSeoMeta({ title: 'Styleguide', robots: 'noindex, nofollow' })

const brand = [
  ['navy', 'bg-brand-navy'],
  ['aqua', 'bg-brand-aqua'],
  ['cyan', 'bg-brand-cyan'],
  ['purple', 'bg-brand-purple'],
  ['pink', 'bg-brand-pink'],
  ['red', 'bg-brand-red'],
  ['yellow', 'bg-brand-yellow'],
  ['green', 'bg-brand-green'],
  ['orange', 'bg-brand-orange'],
  ['grey', 'bg-brand-grey'],
]
const surfaces = [
  ['surface', 'bg-surface'],
  ['surface-raised', 'bg-surface-raised'],
  ['surface-sunken', 'bg-surface-sunken'],
  ['glass', 'bg-glass'],
  ['glass-strong', 'bg-glass-strong'],
  ['ink', 'bg-ink'],
  ['ink-muted', 'bg-ink-muted'],
]
const themes = [
  { key: 'light', cls: 'light' },
  { key: 'dark', cls: 'dark' },
]

const view = ref('map')
const sheetOpen = ref(false)
const dialogOpen = ref(false)
const search = useSearchOpen()
const haptic = useHaptic()
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 pt-[calc(var(--header-h)+2rem)] pb-16 md:px-8">
    <p class="eyebrow text-ink-muted">Kit</p>
    <h1 class="font-light text-5xl uppercase">Styleguide</h1>
    <p class="mt-2 max-w-2xl text-ink-muted">
      Tokens, materials and wrappers for the SO-TIER portal. Everything below renders twice: the light theme, and a
      <code>.dark</code> subtree. Rules: glass on chrome and floating controls only, content on solid surfaces, no glass
      on glass, blur at most 20px.
    </p>

    <div v-for="theme in themes" :key="theme.key" :class="theme.cls">
      <section class="mt-12 space-y-10 rounded-[var(--radius-panel)] bg-background p-5 text-foreground md:p-8" :data-theme-preview="theme.key">
        <h2 class="eyebrow text-accent-ink">{{ theme.key }} theme</h2>

        <div>
          <h3 class="mb-3 font-regular text-lg">Brand and surface tokens</h3>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            <div v-for="[name, cls] in [...brand, ...surfaces]" :key="name" class="space-y-1">
              <div class="h-14 rounded-xl border border-glass-border" :class="cls" />
              <p class="text-[11px] text-ink-muted">{{ name }}</p>
            </div>
          </div>
          <p class="mt-4 text-sm text-ink-muted">
            Type: <span class="font-sans">Proxima Nova Light</span>,
            <span class="font-regular">Regular</span>, <span class="font-bold">Bold</span>,
            <span class="font-serif">Bauer Bodoni</span>. Eyebrow: <span class="eyebrow">Southern Tier</span>
          </p>
          <p class="mt-2 text-xs text-ink-muted">
            Motion: --ease-ios, --ease-spring, --duration-fast/base/slow. Radii: --radius-control, -card, -panel. Safe areas:
            --safe-top/right/bottom/left. Layout: --header-h, --toolbar-h.
          </p>
        </div>

        <div>
          <h3 class="mb-3 font-regular text-lg">Materials (over a photographic backdrop)</h3>
          <div
            class="grid gap-4 rounded-[var(--radius-card)] p-5 sm:grid-cols-2"
            style="background: linear-gradient(135deg, #00bfff, #502989 55%, #ff005c)"
          >
            <div class="glass rounded-2xl p-4">.glass<br /><span class="text-xs text-ink-muted">floating panels</span></div>
            <div class="glass-bar rounded-2xl p-4">.glass-bar<br /><span class="text-xs text-ink-muted">header, toolbar</span></div>
            <div class="glass-surface rounded-2xl p-4">.glass-surface<br /><span class="text-xs text-ink-muted">floating controls</span></div>
            <label class="glass-field block rounded-2xl p-3">
              <span class="eyebrow text-ink-muted">.glass-field</span>
              <input class="mt-1 w-full bg-transparent outline-none" placeholder="Type here (16px)" />
            </label>
          </div>
          <p class="mt-2 text-xs text-ink-muted">
            Content stays solid: <code>.card-surface</code>, <code>.ios-group</code>. Glass falls back to a solid fill without
            backdrop-filter and under reduced transparency / increased contrast.
          </p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div class="ios-group">
              <div v-for="n in 3" :key="n" class="ios-press flex items-center justify-between px-4 py-3">
                <span>.ios-group row {{ n }}</span>
                <Icon name="lucide:chevron-right" class="size-4 text-ink-muted" />
              </div>
            </div>
            <div class="flex items-center gap-4">
              <button class="ios-press card-surface px-5 py-3">.ios-press (press me)</button>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <h3 class="font-regular text-lg">AppButton</h3>
          <div class="flex flex-wrap items-center gap-3">
            <AppButton variant="default">Default</AppButton>
            <AppButton variant="brand">Brand</AppButton>
            <AppButton variant="outline">Outline</AppButton>
            <AppButton variant="secondary">Secondary</AppButton>
            <AppButton variant="ghost">Ghost</AppButton>
            <AppButton variant="glass" size="icon" aria-label="Search" @click="search.toggle()">
              <Icon name="lucide:search" class="size-4" />
            </AppButton>
            <AppButton variant="brand" size="lg" to="/partners">As link</AppButton>
            <AppButton size="xs" @click="haptic.success()">v-haptic xs</AppButton>
          </div>
        </div>

        <div class="space-y-4">
          <h3 class="font-regular text-lg">AppSegmented</h3>
          <AppSegmented
            v-model="view"
            label="View"
            :options="[
              { value: 'map', label: 'Map', icon: 'map' },
              { value: 'list', label: 'List', icon: 'list' },
              { value: 'calendar', label: 'Calendar' },
            ]"
          />
        </div>

        <div class="space-y-4">
          <h3 class="font-regular text-lg">AppCard, AppSkeleton, AppEmpty</h3>
          <div class="grid gap-4 md:grid-cols-3">
            <AppCard>
              <p class="eyebrow text-ink-muted">Partner</p>
              <p class="mt-1 text-lg">Static card</p>
              <p class="text-sm text-ink-muted">Content on a solid surface.</p>
            </AppCard>
            <AppCard to="/partners" interactive>
              <p class="eyebrow text-ink-muted">Link</p>
              <p class="mt-1 text-lg">Interactive card</p>
              <p class="text-sm text-ink-muted">Presses like an iOS row.</p>
            </AppCard>
            <AppSkeleton shape="card" />
          </div>
          <AppSkeleton :lines="3" class="max-w-md" />
          <AppCard padding="none"><AppEmpty title="No partners match" description="Try removing a filter." icon="search-x"><AppButton>Reset filters</AppButton></AppEmpty></AppCard>
        </div>

        <div class="space-y-4">
          <h3 class="font-regular text-lg">AppSheet, AppDialog, AppPageHeader, AppNextStep</h3>
          <div class="flex flex-wrap gap-3">
            <AppButton variant="default" @click="sheetOpen = true">Open sheet (phone) / dialog (desktop)</AppButton>
            <AppButton variant="outline" @click="dialogOpen = true">Open dialog</AppButton>
          </div>
          <AppPageHeader class="rounded-[var(--radius-card)] !pt-10" size="sm" eyebrow="Discover" title="Page header">
            Hero text sits on a navy scrim; pass an image for a photo.
          </AppPageHeader>
          <AppNextStep
            class="!px-0"
            title="Ready for the next step?"
            description="Every page ends with one clear thing to do."
            :actions="[{ label: 'Find a partner', to: '/partners' }, { label: 'Browse events', to: '/events', variant: 'outline' }]"
          />
        </div>
      </section>
    </div>

    <AppSheet v-model:open="sheetOpen" title="Sheet" description="Drag the grabber. Detents at 55% and 92%.">
      <p v-for="n in 12" :key="n" class="py-2 text-ink-muted">Sheet content line {{ n }}</p>
    </AppSheet>
    <AppDialog v-model:open="dialogOpen" title="Dialog" description="Solid surface, centered.">
      <p class="text-ink-muted">Dialog body.</p>
      <template #footer><AppButton variant="default" @click="dialogOpen = false">Done</AppButton></template>
    </AppDialog>
  </div>
</template>
