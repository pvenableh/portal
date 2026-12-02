<script setup lang="ts">
/**
 * The site header: glass chrome, fixed, compacts once the page scrolls. Desktop nav in the middle (items from
 * shared/utils/navigation.ts, a sliding pill under the current section), actions on the right.
 *
 * Slots for later sessions (nothing else in the shell needs to change):
 *   #search   the search button/field. Default: a button calling useSearchOpen().open(), shown when
 *             runtimeConfig.public.features.search is on.
 *   #account  the account menu (sign in / avatar), added by the accounts session.
 */
const route = useRoute()
const nav = useNav()
const compact = useCompactHeader()
const search = useSearchOpen()

const activeIndex = computed(() => nav.header.findIndex((item) => isActivePath(item.to, route.path)))
const { trackEl, setItemRef, thumbStyle } = useSlidingThumb(activeIndex)
</script>

<template>
  <header
    class="glass-bar fixed inset-x-0 top-0 z-40 pt-[var(--safe-top)] transition-[height,box-shadow] duration-[var(--duration-slow)] ease-[var(--ease-ios)]"
    :class="compact ? 'h-[calc(3.25rem+var(--safe-top))] lg:h-[calc(3.5rem+var(--safe-top))]' : 'h-[calc(var(--header-h)+var(--safe-top))]'"
    :data-compact="compact || undefined"
  >
    <div class="mx-auto flex h-full max-w-[100rem] items-center gap-3 px-4 pl-[max(1rem,var(--safe-left))] pr-[max(1rem,var(--safe-right))] lg:px-6">
      <NuxtLink
        to="/"
        aria-label="So-Tier home"
        class="ios-press grid shrink-0 place-items-center rounded-xl bg-brand-aqua transition-[height,width] duration-[var(--duration-slow)] ease-[var(--ease-ios)]"
        :class="compact ? 'h-9 w-11' : 'h-11 w-14'"
      >
        <IconsPortalLogo class="h-[70%] w-auto" />
      </NuxtLink>

      <nav ref="trackEl" aria-label="Primary" class="relative ml-3 hidden items-center lg:flex">
        <span
          class="glass-selected-fill pointer-events-none absolute top-0 bottom-0 left-0 rounded-full transition-[transform,width,opacity] duration-[350ms] ease-[var(--ease-ios)] motion-reduce:transition-none"
          :style="thumbStyle"
          aria-hidden="true"
        />
        <NuxtLink
          v-for="(item, i) in nav.header"
          :key="item.to"
          :ref="setItemRef(i)"
          :to="item.to"
          class="eyebrow relative z-10 rounded-full px-3 py-2.5 whitespace-nowrap text-ink-muted transition-colors hover:text-foreground xl:px-4"
          :class="{ '!text-foreground': i === activeIndex }"
        >
          <span class="xl:hidden">{{ item.short ?? item.label }}</span>
          <span class="hidden xl:inline">{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <div class="ml-auto flex items-center gap-1">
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
        <LayoutThemeToggle class="hidden lg:grid" />
        <slot name="account" />
      </div>
    </div>
  </header>
</template>
