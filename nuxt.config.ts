export default defineNuxtConfig({
	modules: ['@nuxt/ui', '@vercel/analytics', 'nuxt-og-image'],
	css: ['~/assets/css/fonts-merged.css', '~/assets/css/main.css'],
	compatibilityDate: '2026-04-24',
	site: {
		url: 'https://article.sh',
		name: 'Article.sh',
	},
	app: {
		head: {
			meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
			link: [
				{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
				{ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
				{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
				{ rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
				{ rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
				{ rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
				{ rel: 'manifest', href: '/site.webmanifest' },
			],
		},
	},
	ui: {
		prose: true,
	},
})
