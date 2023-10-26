export default defineNuxtConfig({
  ssr: true,
  nitro: {
    preset: "vercel",
  },
  app: {
    pageTransition: {
      name: 'page',
      mode: 'out-in',
    },
  },
  css: [
    {
      src: '~/assets/css/main.css',
      lang: 'postcss',
    },
  ],
  modules: [
    '@nuxt/ui',
    '@vueuse/nuxt',
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    '@samk-dev/nuxt-vcalendar',
  ],
  ui: {
    icons: ['mdi-light', 'heroicons'],
  },
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: '~/tailwind.config.js',
    exposeConfig: false,
    config: {},
    injectPosition: 0,
    viewer: true,
  },
  publicRuntimeConfig: {
    directusUrl: process.env.DIRECTUS_URL,
    assetsUrl: process.env.ASSETS_URL,
    public: {
      directusUrl: process.env.DIRECTUS_URL,
    },
  },
  build: {
    postcss: {
      postcssOptions: {
        plugins: {
          'postcss-import': {},
          'tailwindcss/nesting': {},
          tailwindcss: {},
          autoprefixer: {},
        },
      },
    },
    transpile: ['swiper', '@vueuse/core', '@sendgrid/mail'],
  },
  vite: {
    logLevel: 'info',
    optimizeDeps: {
      include: ['pinia', 'vue'],
    },
  },
})
