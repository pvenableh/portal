<script setup lang="ts">
/** "Feature your business": free for chambers, small businesses and media partners; staff approve each one. */
defineProps<{ wide?: boolean }>()
</script>

<template>
  <aside
    class="flex flex-col justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-foreground/25 bg-surface-sunken p-6"
    :class="wide ? 'md:flex-row md:items-center md:justify-between md:gap-8 md:p-8' : ''"
    aria-label="Feature your business"
  >
    <div>
      <p class="eyebrow text-accent-ink">Free to feature</p>
      <h2 v-if="wide" id="featured-heading" class="mt-1 font-regular text-2xl md:text-3xl">
        Feature your business on Discover
      </h2>
      <h3 v-else class="mt-1 font-regular text-xl">Feature your business</h3>
      <p class="mt-2 max-w-xl text-ink-muted">
        Chambers of commerce, small businesses and local media partners can ask for a featured spot. Sign in, tell us
        about it, and our staff review every request.
      </p>
    </div>
    <AppButton to="/manage" variant="brand" size="lg" class="self-start md:shrink-0">
      <Icon name="lucide:sparkles" />
      Feature your business
    </AppButton>
  </aside>
</template>
