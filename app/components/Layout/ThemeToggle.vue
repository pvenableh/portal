<script setup lang="ts">
// Light/dark switch for the header. The preference lives in @nuxtjs/color-mode (applied before first paint).
const mode = useColorMode()
const isDark = computed(() => mode.value === 'dark')
function toggle() {
  mode.preference = isDark.value ? 'light' : 'dark'
}
</script>

<template>
  <button
    v-haptic
    type="button"
    class="ios-press grid size-10 place-items-center rounded-full text-foreground/80 hover:bg-foreground/[0.06]"
    :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle"
  >
    <ClientOnly>
      <Icon :name="isDark ? 'lucide:sun' : 'lucide:moon'" class="size-5" />
      <template #fallback><Icon name="lucide:moon" class="size-5" /></template>
    </ClientOnly>
  </button>
</template>
