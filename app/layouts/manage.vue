<script setup lang="ts">
// The /manage workspace shell: a glass sidebar on desktop, a glass toolbar on phones (with a slim top bar for the way
// back to the site and the account menu). Entries are MANAGE_NAV (shared/utils/navigation.ts): staff entries only for
// portal moderators and admins, plus "Organization" for people who act for a partner.
import type { ManageNavItem } from '#shared/utils/navigation'

const route = useRoute()
const { me, org } = await useManage()
const nav = computed<ManageNavItem[]>(() => {
  const items = MANAGE_NAV.filter((i) => !i.staff || me.value?.staff)
  if (org.value)
    items.splice(1, 0, { to: `/manage/partner/${org.value.id}`, label: 'Organization', icon: 'building-2' })
  return items
})
const isActive = (to: string) =>
  to === '/manage'
    ? route.path === '/manage'
    : to.startsWith('/manage/partner/')
      ? route.path.startsWith('/manage/partner/')
      : route.path.startsWith(to)
</script>

<template>
  <div class="min-h-dvh bg-surface-sunken text-foreground lg:grid lg:grid-cols-[16rem_1fr]">
    <aside class="glass-bar sticky top-0 hidden h-dvh flex-col gap-6 border-r border-glass-border p-4 lg:flex">
      <NuxtLink to="/" class="flex items-center gap-3" aria-label="Back to the portal">
        <span class="grid h-10 w-12 place-items-center rounded-xl bg-brand-aqua">
          <IconsPortalLogo class="h-6 w-auto" />
        </span>
        <span class="eyebrow">Workspace</span>
      </NuxtLink>
      <nav aria-label="Workspace" class="flex flex-col gap-1">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="ios-press flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink-muted transition-colors hover:bg-foreground/[0.05]"
          :class="{ 'glass-selected-fill !text-foreground': isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          <Icon :name="`lucide:${item.icon}`" class="size-5" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="mt-auto flex items-center justify-between gap-2">
        <AccountMenu placement="sidebar" />
        <LayoutThemeToggle />
      </div>
    </aside>

    <div
      class="glass-bar sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-glass-border px-3 pt-[var(--safe-top)] lg:hidden"
    >
      <NuxtLink to="/" class="flex h-14 items-center gap-2" aria-label="Back to the portal">
        <span class="grid h-9 w-11 place-items-center rounded-xl bg-brand-aqua">
          <IconsPortalLogo class="h-5 w-auto" />
        </span>
        <span class="eyebrow">Workspace</span>
      </NuxtLink>
      <div class="flex items-center gap-1">
        <LayoutThemeToggle />
        <AccountMenu />
      </div>
    </div>

    <main class="pb-toolbar min-w-0 px-4 py-6 lg:px-10 lg:py-10 lg:pb-10">
      <div class="mx-auto w-full max-w-5xl">
        <slot />
      </div>
    </main>

    <nav
      aria-label="Workspace"
      class="glass fixed inset-x-3 bottom-[calc(var(--safe-bottom)+0.75rem)] z-40 mx-auto max-w-md rounded-full lg:hidden"
    >
      <div class="flex h-[var(--toolbar-h)] px-1.5">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          v-haptic
          :to="item.to"
          class="ios-press flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted"
          :class="{ '!text-foreground': isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          <Icon :name="`lucide:${item.icon}`" class="size-[22px]" />
          <span class="max-w-full truncate px-0.5 text-[10px] font-bold tracking-wide">{{ item.label }}</span>
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>
