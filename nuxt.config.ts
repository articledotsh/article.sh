export default defineNuxtConfig({
	modules: ['@nuxt/ui', '@vercel/analytics'],
	css: ['~/assets/css/fonts-merged.css', '~/assets/css/main.css'],
	compatibilityDate: '2026-04-24',
	app: {
		head: {
			title: 'Article.sh',
			meta: [
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{
					name: 'description',
					content:
						'Article.sh is a distraction-free markdown editor for publishing beautiful articles with fast writing, image support, and clean typography.',
				},
				{ name: 'robots', content: 'index,follow' },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:site_name', content: 'Article.sh' },
				{ property: 'og:title', content: 'Article.sh' },
				{
					property: 'og:description',
					content:
						'Write and publish beautiful markdown articles with a fast, minimal editing experience.',
				},
				{ property: 'og:url', content: 'https://article.sh/' },
				{ property: 'og:image', content: 'https://article.sh/android-chrome-512x512.png' },
				{ name: 'twitter:card', content: 'summary_large_image' },
				{ name: 'twitter:title', content: 'Article.sh' },
				{
					name: 'twitter:description',
					content:
						'Write and publish beautiful markdown articles with a fast, minimal editing experience.',
				},
				{ name: 'twitter:image', content: 'https://article.sh/android-chrome-512x512.png' },
			],
			link: [
				{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
				{ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
				{ rel: 'canonical', href: 'https://article.sh/' },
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
