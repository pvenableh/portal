<script setup lang="ts">
/**
 * ManageLogo: an organization's logo on a white tile (logos are drawn for light backgrounds), or a building icon.
 *   <ManageLogo :logo="partner.logo" size="sm" />
 * Sizes: xs (20px, inline with text), sm (32px), md (40px, default), lg (48px). Decorative: the name is written next to it.
 */
const props = withDefaults(defineProps<{ logo?: string | null; size?: 'xs' | 'sm' | 'md' | 'lg' }>(), {
  logo: null,
  size: 'md',
})
const px = { xs: 20, sm: 32, md: 40, lg: 48 }
</script>

<template>
  <span
    class="grid shrink-0 place-items-center overflow-hidden bg-white ring-1 ring-border"
    :class="{
      'size-5 rounded-md': size === 'xs',
      'size-8 rounded-lg': size === 'sm',
      'size-10 rounded-xl': size === 'md',
      'size-12 rounded-2xl': size === 'lg',
    }"
    aria-hidden="true"
  >
    <NuxtImg
      v-if="props.logo"
      :src="props.logo"
      :width="px[size] * 2"
      :height="px[size] * 2"
      fit="contain"
      alt=""
      loading="lazy"
      class="size-full object-contain p-0.5"
    />
    <Icon v-else name="lucide:building-2" class="size-1/2 text-brand-navy" />
  </span>
</template>
