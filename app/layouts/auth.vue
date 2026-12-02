<script setup lang="ts">
// Sign-in, registration and password pages for the st8-auth layer: one centered glass panel on the brand background.
// The layer's pages only need the slot; the radius variables (--st8-auth-radius, --st8-auth-panel-radius) are in tokens.css.
// The panel raises --input (the shadcn field border) so the layer's stock inputs stay visible on the frosted panel.
</script>

<template>
  <div
    class="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-brand-navy px-4 py-[max(2rem,var(--safe-top))] pb-[max(2rem,var(--safe-bottom))]"
  >
    <div
      class="pointer-events-none absolute inset-0 -z-10"
      style="
        background:
          radial-gradient(70% 60% at 85% 0%, rgb(0 255 255 / 0.25), transparent 70%),
          radial-gradient(60% 50% at 0% 100%, rgb(80 41 137 / 0.55), transparent 70%);
      "
      aria-hidden="true"
    />
    <div class="flex w-full max-w-md flex-col gap-6">
      <div class="flex items-center justify-between text-white">
        <NuxtLink to="/" class="grid h-12 w-14 place-items-center rounded-xl bg-brand-aqua" aria-label="So-Tier home">
          <IconsPortalLogo class="h-8 w-auto" />
        </NuxtLink>
        <LayoutThemeToggle class="text-white" />
      </div>
      <main
        class="glass-surface rounded-[var(--st8-auth-panel-radius)] p-6 text-foreground [--input:color-mix(in_oklab,var(--foreground)_24%,transparent)] sm:p-8"
      >
        <slot />
      </main>
    </div>
  </div>
</template>
