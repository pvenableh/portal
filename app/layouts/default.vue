<script setup lang="ts">
import { screen } from '~~/composables/useScreen';

</script>
<template>
  <div class="relative overflow-hidden bg-white transition duration-150 dark:bg-slate-900 lg:overflow-visible">
    <input id="nav-drawer-toggle" type="checkbox" class="hidden" />
    <LayoutHeader />
    <div class="page-content">
      <slot />
    </div>
    <LayoutMobileToolbar />
    <LayoutFooter />
    <LayoutNavDrawer />
    <transition name="screen">
      <LayoutScreen v-if="screen" />
    </transition>
  </div>
</template>

<style>
#page-icon {
  position: fixed;
  z-index: 0;
  opacity: 0.5;
  width: 100%;
  height: auto;
}

.page-content {
  transition: all 0.25s var(--curve);

  .nuxt-page {
    min-height: calc(90vh - 100px);
    z-index: 5;
    position: relative;
  }
}

.screen-enter-from {
  opacity: 0;
}

.screen-enter-active,
.screen-leave-active {
  transition: all .35s var(--curve);
}

.screen-enter,
.screen-leave-to {
  opacity: 0;
}
</style>
