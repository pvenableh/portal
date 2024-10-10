export default defineNuxtConfig({
  ssr: true,
  nitro: {
    preset: 'vercel-edge',
  },
  app: {
    pageTransition: {
      name: 'page',
      mode: 'out-in',
    },
  },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    googleMapsApiKey: 'AIzaSyB1D-WWH7iRloGgME3afABm9s5EYGSSquQ',
    directusUrl: process.env.DIRECTUS_URL,
    assetsUrl: process.env.ASSETS_URL,
    public: {
      directusUrl: process.env.DIRECTUS_URL,
    },
  },
  modules: [
    '@nuxt/devtools',
    [
      '@nuxt/ui',
      {
        icons: ['heroicons', 'mdi'],
      },
    ],
    '@nuxtjs/color-mode',
    '@vueuse/motion/nuxt',
    '@vueuse/nuxt',
    '@samk-dev/nuxt-vcalendar',
    [
      'nuxt-directus-next',
      {
        url: process.env.DIRECTUS_URL,
        moduleConfig: {
          devtools: true,
        },
      },
    ],
    [
      'nuxt-mapbox',
      {
        accessToken:
          'pk.eyJ1IjoicHZlbmFibGVoIiwiYSI6ImNscGxobjF3cjAwNXUycm50aHRldnY5YW4ifQ.TqOx2tnYwtW_traThtFFng',
      },
    ],
    'nuxt-qrcode',
    'nuxt-swiper',
  ],
  plugins: [
    '~/plugins/veevalidate-components.ts',
    '~/plugins/veevalidate-rules.ts',
  ],
  devtools: { enabled: false },
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: '~/tailwind.config.js',
    exposeConfig: false,
    config: {},
    injectPosition: 0,
    viewer: true,
  },
  postcss: {
    plugins: {
      'postcss-import': {},
      'tailwindcss/nesting': {},
      tailwindcss: {},
      autoprefixer: {},
    },
  },
  build: {
    transpile: [
      'swiper',
      'v-calendar',
      '@vueuse/core',
      '@sendgrid/mail',
      '@vee-validate/rules',
    ],
  },
  vite: {
    logLevel: 'info',
    optimizeDeps: {
      include: ['vue'],
    },
  },
})
