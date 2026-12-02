<template>
  <div>
    <NuxtLayout>
      <NuxtLoadingIndicator color="repeating-linear-gradient(to right,#00ffff 0%, #e8fc00 100%)" />
      <NuxtPage />
    </NuxtLayout>
    <Toaster position="top-center" />
  </div>
</template>

<script setup lang="ts">
import { Toaster } from '~/components/ui/sonner'

// Every page: its own canonical address and social-card basics (pages set their own title, description and image).
// The origin is APP_URL at build time; localhost builds fall back to the live address.
const route = useRoute()
const config = useRuntimeConfig()
const origin = computed(() => {
  const url = String(config.public.appUrl || '').replace(/\/$/, '')
  return url && !url.includes('localhost') ? url : 'https://so-tier.com'
})
const canonical = computed(() => `${origin.value}${route.path === '/' ? '' : route.path.replace(/\/$/, '')}`)
useHead({ link: [{ rel: 'canonical', href: canonical }] })
useSeoMeta({
  ogUrl: canonical,
  ogType: 'website',
  ogSiteName: 'SO-TIER',
  ogImage: () => `${origin.value}/icons/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterImage: () => `${origin.value}/icons/og-image.png`,
})
</script>
