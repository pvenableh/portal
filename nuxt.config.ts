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

	css: ['~/assets/css/tailwind.css', '~/assets/css/main.css'],

	runtimeConfig: {
		googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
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
		'@nuxt/icon',
		['@vee-validate/nuxt', { autoImports: true }],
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
				accessToken: process.env.MAPBOX_ACCESS_TOKEN,
			},
		],
		'nuxt-qrcode',
		'nuxt-swiper',
	],

	plugins: [],

	devtools: { enabled: false },
	postcss: {
		plugins: {
			'postcss-import': {},
			'tailwindcss/nesting': {},
			tailwindcss: {},
			autoprefixer: {},
		},
	},

	build: {
		transpile: ['swiper', 'v-calendar', '@vueuse/core', '@sendgrid/mail'],
	},

	vite: {
		logLevel: 'info',
		optimizeDeps: {
			include: ['vue'],
		},
	},

	compatibilityDate: '2024-10-10',
});
