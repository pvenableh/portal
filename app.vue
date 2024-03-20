<script setup>
useHead({
  titleTemplate: 'So-Tier - The Southern Tier Regional Portal',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
  charset: 'utf-8',
  meta: [
    {
      hid: 'description',
      name: 'description',
      content: '',
    },
    {
      hid: 'og:url',
      property: 'og:url',
      content: 'https://so-tier.com',
    },
    {
      hid: 'fb:app_id',
      property: 'fb:app_id',
      content: '334107333990799',
    },
    {
      hid: 'og:image',
      property: 'og:image',
      content: '',
    },
    {
      hid: 'og:title',
      property: 'og:title',
      content: '',
    },
    {
      hid: 'og:description',
      property: 'og:description',
      content: '',
    },
    {
      hid: 'twitter:card',
      name: 'twitter:card',
      content: 'summary_large_image',
    },
    {
      name: 'msapplication-TileColor',
      content: '#ffffff',
    },
    {
      name: 'msapplication-TileImage',
      content: '/icons/ms-icon-144x144.png',
    },
    {
      name: 'theme-color',
      content: '#ffffff',
    },
  ],

  link: [
    {
      rel: 'preconnect',
      href: 'https://manage.so-tier.com',
      crossorigin: 'true',
    },
    {
      rel: 'icon',
      type: 'image/x-icon',
      href: '/favicon.ico',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '57x57',
      href: '/icons/apple-icon-57x57.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '60x60',
      href: '/icons/apple-icon-60x60.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '72x72',
      href: '/icons/apple-icon-72x72.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '76x76',
      href: '/icons/apple-icon-76x76.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '114x114',
      href: '/icons/apple-icon-114x114.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '120x120',
      href: '/icons/apple-icon-120x120.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '144x144',
      href: '/icons/apple-icon-144x144.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '152x152',
      href: '/icons/apple-icon-152x152.png',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '180x180',
      href: '/icons/apple-icon-180x180.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '192x192',
      href: '/icons/android-icon-192x192.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '32x32',
      href: '/icons/favicon-32x32.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '96x96',
      href: '/icons/favicon-96x96.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '16x16',
      href: '/icons/favicon-16x16.png',
    },
    {
      rel: 'manifest',
      href: '/manifest.json',
    },
  ],
  script: [
    // {
    //   src: 'https://plausible.io/js/plausible.js',
    //   defer: true,
    //   'data-domain': 'huestudios.com',
    // },
    // {
    //   src: 'https://js.stripe.com/v3/',
    //   defer: true,
    // },
  ],
  bodyAttrs: {},
})
const toast = useToast()

onMounted(() => {
  toast.add({
    icon: 'i-heroicons-exclamation-triangle',
    title: 'So-Tier Beta Release',
    description: 'This is a beta release of the So-Tier Portal.  We will be adding more data and functionality as we progress.  Feel free to email us any thoughts!  We appreciate your support!',
    timeout: 0,
    color: 'cyan',
    closeButton: { icon: 'i-heroicons-x-mark', color: 'cyan', variant: 'solid', padded: true, size: '2xs', ui: { rounded: 'rounded-full' } },
    position: 'top-0 bottom-auto'
    // actions: [{
    //   label: 'CLOSE',
    //   click: () => {

    //   }
    // }]
  })
})
</script>

<template>
  <div>
    <NuxtLayout>
      <NuxtLoadingIndicator color="repeating-linear-gradient(to right,#00ffff
    0%, #e8fc00 100%)" />
      <NuxtPage />
    </NuxtLayout>
    <UNotifications />
  </div>
</template>
