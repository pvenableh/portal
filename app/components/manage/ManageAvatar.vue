<script setup lang="ts">
/**
 * ManageAvatar: a person's profile photo, or their initials on navy when they have none.
 *   <ManageAvatar :name="user.name" :avatar="user.avatar" size="md" />
 * Sizes: sm (32px), md (40px, default), lg (48px). Decorative: the name is always written next to it.
 */
const props = withDefaults(defineProps<{ name: string; avatar?: string | null; size?: 'sm' | 'md' | 'lg' }>(), {
  avatar: null,
  size: 'md',
})
const avatarUrl = useAvatarUrl()
const px = { sm: 32, md: 40, lg: 48 }
const initials = computed(
  () =>
    props.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '?',
)
</script>

<template>
  <span
    class="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-navy font-bold text-brand-aqua ring-1 ring-glass-border"
    :class="{
      'size-8 text-[11px]': size === 'sm',
      'size-10 text-sm': size === 'md',
      'size-12 text-base': size === 'lg',
    }"
    aria-hidden="true"
  >
    <img
      v-if="props.avatar"
      :src="avatarUrl(props.avatar, px[size] * 2)"
      alt=""
      loading="lazy"
      class="size-full object-cover"
    />
    <template v-else>{{ initials }}</template>
  </span>
</template>
