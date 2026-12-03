<script setup lang="ts">
/**
 * The site header: glass chrome, fixed, compacts once the page scrolls. Desktop nav in the middle (items from
 * shared/utils/navigation.ts, a sliding pill under the current section), actions on the right. Inside /manage the
 * nav carries the workspace entries instead (useShellNav) and a "Workspace" label sits by the logo.
 *
 * Slots for later sessions (nothing else in the shell needs to change):
 *   #search   the search button/field. Default: a button calling useSearchOpen().open(), shown when
 *             runtimeConfig.public.features.search is on.
 *   #account  the account menu (sign in / avatar), added by the accounts session.
 */
const nav = useNav()
const shell = useShellNav()
const compact = useCompactHeader()
const search = useSearchOpen()

const items = computed(() => shell.value.header)
const activeIndex = computed(() => items.value.findIndex((item) => shell.value.isActive(item.to)))
const { trackEl, setItemRef, thumbStyle } = useSlidingThumb(activeIndex, () => items.value.map((i) => i.to).join())
</script>

<template>
  <header
    class="glass fixed inset-x-3 top-[calc(var(--safe-top)+0.75rem)] z-40 mx-auto max-w-6xl rounded-full transition-[height] duration-[var(--duration-slow)] ease-[var(--ease-ios)]"
    :class="compact ? 'h-12' : 'h-14'"
    :data-compact="compact || undefined"
  >
    <div class="flex h-full items-center gap-2 pr-2 pl-5">
      <NuxtLink
        to="/"
        aria-label="So-Tier home"
        class="ios-press flex shrink-0 items-center text-foreground transition-[height] duration-[var(--duration-slow)] ease-[var(--ease-ios)]"
        :class="compact ? 'h-7' : 'h-9'"
      >
        <IconsPortalLogo color="currentColor" color2="var(--color-brand-aqua)" class="h-full w-auto" />
      </NuxtLink>
      <NuxtLink
        v-if="shell.workspace"
        to="/manage"
        class="eyebrow ios-press hidden shrink-0 rounded-full bg-brand-aqua/20 px-2.5 py-1 text-[10px] tracking-[0.15em] text-accent-ink lg:inline-flex"
      >
        Workspace
      </NuxtLink>

      <nav ref="trackEl" aria-label="Primary" class="relative mx-auto hidden items-center md:flex">
        <span
          class="glass-selected-fill pointer-events-none absolute top-0 bottom-0 left-0 rounded-full transition-[transform,width,opacity] duration-[350ms] ease-[var(--ease-ios)] motion-reduce:transition-none"
          :style="thumbStyle"
          aria-hidden="true"
        />
        <NuxtLink
          v-for="(item, i) in items"
          :key="item.to"
          :ref="setItemRef(i)"
          :to="item.to"
          class="eyebrow relative z-10 rounded-full px-1.5 py-2.5 text-[10px] tracking-[0.1em] whitespace-nowrap text-ink-muted transition-colors hover:text-foreground lg:px-3 lg:text-[11px] lg:tracking-[0.2em] 2xl:px-4"
          :class="{ '!text-foreground': i === activeIndex }"
        >
          <span class="xl:hidden">{{ item.short ?? item.label }}</span>
          <span class="hidden xl:inline">{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <div class="ml-auto flex items-center gap-1 md:ml-0">
        <slot name="search">
          <button
            v-if="nav.flags.search"
            v-haptic
            type="button"
            class="ios-press grid size-10 place-items-center rounded-full text-foreground/80 hover:bg-foreground/[0.06]"
            aria-label="Search"
            @click="search.open()"
          >
            <Icon name="lucide:search" class="size-5" />
          </button>
        </slot>
        <LayoutThemeToggle class="hidden md:grid" />
        <slot name="account" />
      </div>
    </div>
  </header>
</template>
