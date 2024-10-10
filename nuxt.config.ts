export default defineNuxtConfig({
  ssr: true,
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
    '@nuxt/ui',
    '@nuxtjs/color-mode',
    '@vueuse/motion/nuxt',
    '@vueuse/nuxt',
    '@samk-dev/nuxt-vcalendar',
    'nuxt-directus-next',
    'nuxt-mapbox',
    'nuxt-qrcode',
    'nuxt-swiper',
  ],
  plugins: [
    '~/plugins/veevalidate-components.ts',
    '~/plugins/veevalidate-rules.ts',
  ],
  devtools: { enabled: false },
  ui: {
    // icons: ['mdi-light', 'heroicons'],
    icons: 'all',
  },
  directus: {
    url: process.env.DIRECTUS_URL,
    moduleConfig: {
      devtools: true,
    },
  },
  mapbox: {
    accessToken:
      'pk.eyJ1IjoicHZlbmFibGVoIiwiYSI6ImNscGxobjF3cjAwNXUycm50aHRldnY5YW4ifQ.TqOx2tnYwtW_traThtFFng',
  },
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: '~/tailwind.config.js',
    exposeConfig: false,
    config: {},
    injectPosition: 0,
    viewer: true,
  },

  build: {
    // postcss: {
    //   postcssOptions: {
    //     plugins: {
    //       'postcss-import': {},
    //       'tailwindcss/nesting': {},
    //       tailwindcss: {},
    //       autoprefixer: {},
    //     },
    //   },
    // },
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
