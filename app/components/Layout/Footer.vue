<script setup lang="ts">
// Footer: solid surface (content, not chrome). Links come from shared/utils/navigation.ts. On phones it leaves room for
// the bottom toolbar.
const nav = useNav()
</script>

<template>
  <footer class="pb-toolbar relative z-10 border-t border-glass-border bg-surface-sunken text-foreground lg:pb-0">
    <div class="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[1.2fr_1fr] md:py-16">
      <div class="flex flex-col gap-4">
        <NuxtLink to="/" class="grid h-14 w-16 place-items-center rounded-2xl bg-brand-aqua" aria-label="So-Tier home">
          <IconsPortalLogo class="h-9 w-auto" />
        </NuxtLink>
        <p class="eyebrow">Southern Tier 8 Regional Board</p>
        <address class="text-sm leading-relaxed text-ink-muted not-italic">
          49 Court Street, Suite 222<br />
          Binghamton, NY 13901<br />
          <a href="tel:6077241327" class="text-foreground underline-offset-4 hover:underline">607.724.1327</a>
        </address>
      </div>
      <nav aria-label="Footer" class="grid grid-cols-2 gap-x-6 gap-y-1">
        <NuxtLink
          v-for="item in nav.all"
          :key="item.to"
          :to="item.to"
          class="py-1.5 text-sm text-ink-muted transition-colors hover:text-foreground"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>
    </div>
    <div
      class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-glass-border px-6 py-6 text-[11px] tracking-widest text-ink-muted uppercase sm:flex-row"
    >
      <span>&#169; {{ new Date().getFullYear() }} Southern Tier 8</span>
      <a href="https://huestudios.com" target="_blank" rel="noopener" class="web-designer inline-flex items-center gap-1">
        designed by
        <svg id="hue-logo" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 98.44 48.62">
            
            <path
              class="h"
              d="M347.41,282.12h6.28v19.35c2-3.5,6.14-5.48,10.77-5.48,3.5,0,8.52,1.25,10.44,5.28.66,1.32,1.12,2.91,1.12,7.73v20.74h-3.56c-5.61,0-2.78-19.62-2.78-19.62,0-3,0-9.38-7.13-9.38a8.57,8.57,0,0,0-7.79,4.43c-1.06,1.85-1.06,5-1.06,7v17.57h-6.28Z"
              transform="translate(-347.41 -282.12)"
            />
            <path
              class="h"
              d="M388.17,296.59v21.34c0,3.24.73,7.33,7.07,7.33,3.1,0,6-1.06,7.79-3.7,1.39-2,1.39-4.56,1.39-6.21,0,0-1.87-18.76,2.07-18.76h4.33v27c0,.66.13,4.36.2,6.21h-6.47l-.13-5.68c-1.19,2.31-3.44,6-10.57,6-8.19,0-12-4.69-12-11.23V296.59Z"
              transform="translate(-347.41 -282.12)"
            />
            <path
              class="h"
              d="M422,314.29c-.13,6.87,2.71,12,9.51,12,5.93,0,6.3-6.87,9.67-6.87h4.33a11.26,11.26,0,0,1-2.84,6.94c-1.45,1.65-4.76,4.43-11.43,4.43-10.44,0-15.39-6.47-15.39-17,0-6.54,1.32-12,6.54-15.59,3.17-2.25,7.13-2.44,9.05-2.44,14.86,0,14.53,13.15,14.4,18.56Zm17.51-4.36c.07-3.17-.53-9.78-8.19-9.78-4,0-8.92,2.44-9,9.78Z"
              transform="translate(-347.41 -282.12)"
            />
          </svg>
      </a>
    </div>
  </footer>
</template>

<style scoped>
.web-designer svg {
  width: 35px;
  height: auto;
  fill: currentColor;
  stroke: none;
}
.web-designer:hover svg path {
  fill: var(--color-brand-red);
  transition: fill 0.3s linear;
}
</style>
