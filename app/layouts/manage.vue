<script setup lang="ts">
// The /manage workspace shell (accounts session fills it): a glass sidebar on desktop, a glass toolbar on phones.
// Navigation entries are MANAGE_NAV in shared/utils/navigation.ts (placeholders for now).
const route = useRoute()
const isActive = (to: string) => (to === '/manage' ? route.path === '/manage' : route.path.startsWith(to))
</script>

<template>
  <div class="min-h-dvh bg-surface-sunken text-foreground lg:grid lg:grid-cols-[16rem_1fr]">
    <aside
      class="glass-bar sticky top-0 hidden h-dvh flex-col gap-6 border-r border-glass-border p-4 lg:flex"
    >
      <NuxtLink to="/" class="flex items-center gap-3" aria-label="Back to the portal">
        <span class="grid h-10 w-12 place-items-center rounded-xl bg-brand-aqua"><IconsPortalLogo class="h-6 w-auto" /></span>
        <span class="eyebrow">Workspace</span>
      </NuxtLink>
      <nav aria-label="Workspace" class="flex flex-col gap-1">
        <NuxtLink
          v-for="item in MANAGE_NAV"
          :key="item.to"
          :to="item.to"
          class="ios-press flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink-muted transition-colors hover:bg-foreground/[0.05]"
          :class="{ 'glass-selected-fill !text-foreground': isActive(item.to) }"
        >
          <Icon :name="`lucide:${item.icon}`" class="size-5" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="mt-auto flex items-center justify-between">
        <slot name="account" />
        <LayoutThemeToggle />
      </div>
    </aside>

    <main class="pb-toolbar min-w-0 px-4 py-6 pt-[max(1.5rem,var(--safe-top))] lg:px-10 lg:py-10 lg:pb-10">
      <slot />
    </main>

    <nav aria-label="Workspace" class="glass fixed inset-x-3 bottom-[calc(var(--safe-bottom)+0.75rem)] z-40 mx-auto max-w-md rounded-full lg:hidden">
      <div class="flex h-[var(--toolbar-h)] px-1.5">
        <NuxtLink
          v-for="item in MANAGE_NAV"
          :key="item.to"
          v-haptic
          :to="item.to"
          class="ios-press flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted"
          :class="{ '!text-foreground': isActive(item.to) }"
        >
          <Icon :name="`lucide:${item.icon}`" class="size-[22px]" />
          <span class="text-[10px] font-bold tracking-wide">{{ item.label }}</span>
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>
