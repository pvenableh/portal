<script setup lang="ts">
/** One featured spot. Always labelled "Featured", so no one mistakes it for an editorial pick. `wide` is the spotlight. */
import { PROMOTION_KIND_LABELS, type PublicPromotion } from '#shared/promotions'

defineProps<{ promotion: PublicPromotion; wide?: boolean }>()
const assetUrl = useAssetUrl()
</script>

<template>
  <article class="card-surface flex flex-col overflow-hidden" :class="wide ? 'md:grid md:grid-cols-2' : ''">
    <div class="relative aspect-[16/10] bg-brand-navy" :class="wide ? 'md:aspect-auto md:min-h-72' : ''">
      <img
        v-if="promotion.image"
        :src="assetUrl(promotion.image, 'medium')"
        :alt="promotion.title"
        loading="lazy"
        class="size-full object-cover"
      />
      <Icon v-else name="lucide:sparkles" class="absolute inset-0 m-auto size-10 text-brand-aqua/70" />
      <span
        class="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand-navy px-3 py-1 text-xs font-bold tracking-wider text-brand-aqua uppercase"
      >
        <Icon name="lucide:star" class="size-3" />
        Featured
      </span>
    </div>
    <div class="flex flex-1 flex-col gap-2 p-5 md:p-6">
      <p class="eyebrow text-ink-muted">{{ PROMOTION_KIND_LABELS[promotion.kind] }}</p>
      <h3 class="font-regular text-xl leading-snug md:text-2xl">{{ promotion.title }}</h3>
      <p v-if="promotion.by && promotion.by !== promotion.title" class="text-sm text-ink-muted">
        from {{ promotion.by }}
      </p>
      <p v-if="promotion.blurb" class="text-ink-muted">{{ promotion.blurb }}</p>
      <div v-if="promotion.linkUrl" class="mt-auto pt-3">
        <AppButton :to="promotion.linkUrl" external variant="default">
          {{ promotion.linkLabel || 'Learn more' }}
          <Icon name="lucide:arrow-up-right" />
        </AppButton>
      </div>
    </div>
  </article>
</template>
