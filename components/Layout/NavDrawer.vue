<template>
  <div
    @click="closeNavDrawer"
    id="nav-drawer"
    class="flex items-center justify-center flex-col nav-drawer"
    ref="navDrawerRef"
  >
    <div class="nav-drawer__menu-box p-4 overflow-y-auto relative">
      <XIcon class="cursor-pointer h-8 heroicon-sw-1.2 close-btn" />
      <ul tabindex="0" class="nav-drawer__menu w-52">
        <!-- <li>
          <label tabindex="0" class="opacity-25">Shop</label>

          <ul class="ml-6">
            <li><nuxt-link to="/">Ring Shop</nuxt-link></li>
            <li><nuxt-link to="/">Necklace Shop</nuxt-link></li>
    
          </ul>
        </li> -->
        <li><nuxt-link to="/" class="mr-4">About</nuxt-link></li>
        <li>
          <nuxt-link to="/" class="mr-4">Gemstone Guide</nuxt-link>
        </li>
        <li><nuxt-link to="/" class="mr-4">Magazine</nuxt-link></li>
        <li><nuxt-link to="/">Customize</nuxt-link></li>
      </ul>
    </div>
  </div>
</template>
<script setup>
import { XIcon } from '@heroicons/vue/outline'
import { onClickOutside } from '@vueuse/core'
import { closeScreen } from '~~/composables/useScreen'
const navDrawerRef = ref(null)
function closeNavDrawer() {
  const element = document.getElementById('nav-drawer-toggle')
  element.checked = false
  closeScreen()
}
onClickOutside(navDrawerRef, (event) => {
  closeNavDrawer()
})
</script>
<style scoped>
.nav-drawer {
  min-height: 100vh;
  max-height: 100vh;
  position: fixed;
  left: 0px;
  top: 0px;
  z-index: 30;
  background: var(--white);
  transform: translateX(-100%);
  transition: 0.25s var(--curve);
  @apply shadow-lg;
  .close-btn {
    /* right: 0px;
    top: 0px;
    @apply absolute; */
  }
  &__menu-box {
  }
  &__menu {
    li {
      @apply my-1;
      a,
      label {
        font-size: 13px;
        letter-spacing: 0.3em;
        @apply block uppercase  py-1;
      }
    }
  }
}
#nav-drawer-toggle:checked ~ .nav-drawer {
  transform: translateX(0%);
}
#nav-drawer-toggle:checked ~ .page-content {
  /* transform: matrix(1, 0, 0, 1, 8, 0); */
  transform: translateX(8px);
  filter: blur(2px);
}

/* #nav-drawer-toggle:checked ~ .nav-drawer > .nav-drawer-overlay {
  background: rgba(48, 54, 64, 0.4);
  opacity: 0.999999;
  visibility: visible;
} */
</style>
