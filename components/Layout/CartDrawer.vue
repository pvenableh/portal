<template>
  <div
    @click="closeCartDrawer"
    id="cart-drawer"
    class="flex items-center justify-center flex-col cart-drawer"
    ref="cartDrawerRef"
  >
    <div class="p-4 overflow-y-auto w-80 bg-base-100 text-base-content">
      <XIcon class="cursor-pointer h-8 heroicon-sw-1.2" />
      <h4 class="uppercase tracking-widest w-full text-center text-xs">
        Shopping Cart
      </h4>
    </div>
  </div>
</template>
<script setup>
import { XIcon } from '@heroicons/vue/outline'
import { onClickOutside } from '@vueuse/core'
import { closeScreen } from '~~/composables/useScreen'
const cartDrawerRef = ref(null)
onClickOutside(cartDrawerRef, (event) => {
  closeCartDrawer()
})
function closeCartDrawer() {
  const element = document.getElementById('cart-drawer-toggle')
  element.checked = false
  closeScreen()
}
</script>
<style lang="postcss">
.cart-drawer {
  min-height: 100vh;
  max-height: 100vh;
  position: fixed;
  right: 0px;
  top: 0px;
  z-index: 30;
  background: var(--white);
  transform: translateX(100%);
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
        @apply block uppercase tracking-widest py-1;
      }
    }
  }
}
#cart-drawer-toggle:checked ~ .cart-drawer {
  transform: translateX(0%);
}
#cart-drawer-toggle:checked ~ .page-content {
  /* transform: matrix(1, 0, 0, 1, -8, 0); */
  transform: translateX(-8px);
  filter: blur(2px);
}
</style>
