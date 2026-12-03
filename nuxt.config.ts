import tailwindcss from '@tailwindcss/vite'

const directusUrl = (process.env.DIRECTUS_URL || 'https://manage.so-tier.com').replace(/\/$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',

  // Sign-in, the shared profile and per-app access come from the shared ST8 auth layer (hue-studios/st8-layers, pinned
  // in package.json). Its README is the contract: node_modules/@hue-studios/st8-layers/st8-auth/README.md.
  extends: ['@hue-studios/st8-layers/st8-auth/nuxt.config'],

  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxtjs/color-mode',
    '@vueuse/nuxt',
    'nuxt-mapbox',
    'nuxt-qrcode',
  ],

  // Only .vue files are components: shadcn-vue folders also hold index.ts barrels, which Nuxt would register twice.
  // app/components/ui is not auto-registered at all: import base components from their barrel
  // (`import { Button } from '~/components/ui/button'`).
  components: [{ path: '~/components', extensions: ['vue'], ignore: ['ui/**'] }],

  css: ['~/assets/css/main.css', 'vue-sonner/style.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      titleTemplate: 'So-Tier - The Southern Tier Regional Portal',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'SO-TIER' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'format-detection', content: 'telephone=no' },
        {
          name: 'description',
          content:
            'The official gateway to the Southern Tier of New York: discover the region, find partners, sites and events across eight counties.',
        },
        { property: 'fb:app_id', content: '334107333990799' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'msapplication-TileColor', content: '#ffffff' },
        { name: 'msapplication-TileImage', content: '/icons/ms-icon-144x144.png' },
        { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#0a121c', media: '(prefers-color-scheme: dark)' },
      ],
      // Runs before first paint: flags an installed (home screen) launch so CSS can react without a flash.
      script: [
        {
          innerHTML:
            "(function(){try{if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)document.documentElement.setAttribute('data-standalone','')}catch(e){}})()",
          tagPosition: 'head',
        },
      ],
      link: [
        { rel: 'preconnect', href: directusUrl, crossorigin: 'anonymous' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '57x57', href: '/icons/apple-icon-57x57.png' },
        { rel: 'apple-touch-icon', sizes: '60x60', href: '/icons/apple-icon-60x60.png' },
        { rel: 'apple-touch-icon', sizes: '72x72', href: '/icons/apple-icon-72x72.png' },
        { rel: 'apple-touch-icon', sizes: '76x76', href: '/icons/apple-icon-76x76.png' },
        { rel: 'apple-touch-icon', sizes: '114x114', href: '/icons/apple-icon-114x114.png' },
        { rel: 'apple-touch-icon', sizes: '120x120', href: '/icons/apple-icon-120x120.png' },
        { rel: 'apple-touch-icon', sizes: '144x144', href: '/icons/apple-icon-144x144.png' },
        { rel: 'apple-touch-icon', sizes: '152x152', href: '/icons/apple-icon-152x152.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/icons/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/icons/android-icon-192x192.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/icons/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/icons/favicon-96x96.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/icons/favicon-16x16.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
    },
  },

  runtimeConfig: {
    // Server only. Intentionally empty: the scoped "Portal Server" token is read from DIRECTUS_SERVER_TOKEN at runtime
    // (server/utils/directus.ts), so it is never baked into the build. NUXT_DIRECTUS_SERVER_TOKEN also works.
    directusServerToken: '',
    // st8-auth: which ST8 app this is, and the apps a password-reset link may return to (app → origin; '' = APP_URL).
    // ST8_ACCESS_SYNC_SECRET, SENDGRID_* and DIRECTUS_AVATAR_FOLDER are read from the environment at runtime.
    st8Auth: {
      app: 'portal',
      apps: { portal: '' },
    },
    // /manage uploads (server/utils/manageMedia.ts). Each is a Directus Files folder id; empty = the folder of that name
    // ("Events", "News", "Logos", "Development Opportunities"), else the Files root. NUXT_MANAGE_FOLDERS_<KEY>.
    manage: {
      folders: { events: '', news: '', logos: '', opportunities: '', podcasts: '', promotions: '' },
    },
    // Server only. Empty unless set (NUXT_DIRECTUS_READ_TOKEN): the public client needs no token, and this is never the
    // admin DIRECTUS_TOKEN, which is for scripts/ only.
    directusReadToken: '',
    // ChamberMaster event feeds (server/utils/chambermaster.ts). Keys come from the environment only.
    chambermaster: {
      otsegoKey: '',
      cortlandKey: '',
      tompkinsKey: '',
      tiogaKey: '',
    },
    public: {
      directusUrl,
      // This site's public origin: links in emails (password reset, partner invites). APP_URL at build time,
      // NUXT_PUBLIC_APP_URL at runtime.
      appUrl: process.env.APP_URL || 'http://localhost:3000',
      st8Auth: {
        appName: 'SO-TIER',
        // Emails' accent. Navy, not aqua: white button text has to be readable on it.
        brandColor: '#011529',
        // The site is public; only the workspace needs a session (app/middleware from the layer).
        defaultAccess: 'public' as const,
        protectedRoutes: ['/manage/'],
      },
      // Switches for sections that are not built yet. Rebuilding So-Tier is hidden for now; NUXT_PUBLIC_FEATURES_REBUILDING=true turns the nav item on.
      features: { rebuilding: false, search: true, accounts: true },
    },
  },

  // Caching, redirects and headers for the public site. Public pages get `isr: 300`: Vercel ISR with a five-minute
  // expiration (Nitro serves them stale-while-revalidate elsewhere). Not `swr`: on Vercel that emitted
  // `expiration: false`, so pages stayed cached until the next deploy. They render signed out and share one copy
  // (st8-auth's st8-cached-pages plugin drops cookies for these routes, and the account menu is client-only). The
  // workspace, auth pages and anything under /api/auth never get a cache rule.
  routeRules: {
    '/': { isr: 300 },
    '/partners': { isr: 300 },
    '/partners/**': { isr: 300 },
    '/discover-southern-tier': { isr: 300 },
    '/industries': { isr: 300 },
    '/public-investments': { isr: 300 },
    '/development-opportunities': { isr: 300 },
    '/development-opportunities/**': { isr: 300 },
    '/events': { isr: 300 },
    '/news-stories': { isr: 300 },
    '/rebuilding-so-tier': { isr: 300 },
    '/rebuilding-so-tier/**': { isr: 300 },

    // Old or guessable addresses of sections that exist under another name.
    '/discover': { redirect: { to: '/discover-southern-tier', statusCode: 301 } },
    '/industry': { redirect: { to: '/industries', statusCode: 301 } },
    '/investments': { redirect: { to: '/public-investments', statusCode: 301 } },
    '/opportunities': { redirect: { to: '/development-opportunities', statusCode: 301 } },
    '/news': { redirect: { to: '/news-stories', statusCode: 301 } },
    '/stories': { redirect: { to: '/news-stories', statusCode: 301 } },
    '/partner': { redirect: { to: '/partners', statusCode: 301 } },
    '/rebuilding': { redirect: { to: '/rebuilding-so-tier', statusCode: 301 } },
    '/podcast': { redirect: { to: '/rebuilding-so-tier/podcast', statusCode: 301 } },
    '/podcasts': { redirect: { to: '/rebuilding-so-tier/podcast', statusCode: 301 } },
    '/signin': { redirect: { to: '/login', statusCode: 301 } },
    '/register': { redirect: { to: '/auth/register', statusCode: 301 } },

    // Public read routes: the CDN may hold them for five minutes (the handlers cache too). Search answers vary by query
    // and the Ask route is a POST, so they are left out.
    '/api/partners/**': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/services/**': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/industries': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/projects': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/opportunities/**': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/news': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/events': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/chambermaster-events': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/assets': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    '/api/housing-callout': { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } },

    // Not for search engines.
    '/styleguide': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/styleguide-frame': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/styleguide-frame/**': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/codes': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/manage/**': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/login': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/auth/**': { headers: { 'x-robots-tag': 'noindex, nofollow' } },

    // Security headers on everything. CSP: Mapbox GL needs blob workers and its own API/tiles/events hosts; podcast
    // embeds are YouTube (no-cookie), Spotify and Vimeo; images come from Directus (either instance) so https: is
    // allowed for img/media. Inline scripts and styles are Nuxt's own payload, color-mode and Vue's scoped styles.
    '/**': {
      headers: {
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'x-frame-options': 'SAMEORIGIN',
        'permissions-policy': 'camera=(), microphone=(), payment=(), geolocation=(self)',
        'content-security-policy': [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' blob:",
          "style-src 'self' 'unsafe-inline' https://api.mapbox.com",
          "img-src 'self' data: blob: https:",
          "media-src 'self' https:",
          "font-src 'self' data:",
          "connect-src 'self' https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com",
          "worker-src 'self' blob:",
          "child-src 'self' blob:",
          'frame-src https://www.youtube-nocookie.com https://open.spotify.com https://player.vimeo.com',
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'self'",
        ].join('; '),
      },
    },
  },

  // The public Mapbox token (pk.*): MAPBOX_ACCESS_TOKEN at build time or NUXT_PUBLIC_MAPBOX_ACCESS_TOKEN at runtime.
  mapbox: {
    accessToken: process.env.MAPBOX_ACCESS_TOKEN || '',
  },

  colorMode: {
    classSuffix: '',
    preference: 'light',
    fallback: 'light',
    storageKey: 'portal-color-mode',
  },

  icon: {
    // Keep the icon CSS in a cascade layer so Tailwind size utilities win over its 1em default.
    cssLayer: 'base',
    serverBundle: 'local',
    clientBundle: { scan: true },
  },

  image: {
    provider: 'directus',
    directus: { baseURL: `${directusUrl}/assets/` },
  },

  fonts: {
    // Proxima Nova and Bauer Bodoni are self-hosted (app/assets/css/fonts.css); nothing is fetched from a provider.
    providers: { google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false },
  },

  nitro: {
    preset: 'vercel',
    // sanitize-html is CommonJS but require()s htmlparser2, which is ESM-only. Vercel's Node runtime can't require() ESM,
    // so both are bundled (the same fix as Insider). Check with `node --no-experimental-require-module
    // .output/server/index.mjs` after dependency updates.
    externals: {
      inline: [
        'sanitize-html',
        'htmlparser2',
        'domhandler',
        'domutils',
        'dom-serializer',
        'domelementtype',
        'entities',
      ],
    },
  },

  hooks: {
    // st8-auth's shared/utils/slug.ts exports a `slugify` that isn't null-safe, and as a shared util it would win over
    // the portal's own app/utils/strings.ts one in Vue code (map markers pass null categories). Keep the portal's in the
    // app; the layer's server code still gets its own through Nitro.
    'imports:extend'(imports) {
      for (let i = imports.length - 1; i >= 0; i--) {
        const item = imports[i]!
        if (item.name === 'slugify' && item.from.includes('st8-auth/shared/utils/slug')) imports.splice(i, 1)
      }
    },
  },

  experimental: {
    // Prefetch a page's data when a link is hovered or focused, not for every link in view (the home page was pulling
    // the payloads of Discover and Events before anyone asked for them).
    defaults: { nuxtLink: { prefetchOn: { visibility: false, interaction: true } } },
  },

  typescript: {
    strict: true,
  },
})
