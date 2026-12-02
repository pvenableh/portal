<script setup lang="ts">
// The public shell: glass header, page content, phone toolbar, footer. Pages render inside #page-container, where the
// page-slide transition (plugins/page-slide.client.ts) overlaps outgoing and incoming pages.
// SearchDialog is mounted once here; the header's search button opens it through useSearchOpen.
// Later: fill LayoutHeader's #account slot (accounts session).
useEdgeSwipeBack()
</script>

<template>
  <div class="relative min-h-dvh bg-background text-foreground">
    <a
      href="#main"
      class="sr-only z-50 rounded-full bg-brand-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      Skip to content
    </a>
    <LayoutHeader />
    <div id="page-container">
      <main id="main" class="min-h-[70dvh]">
        <slot />
      </main>
      <LayoutFooter />
    </div>
    <LayoutMobileToolbar />
    <SearchDialog />
  </div>
</template>
