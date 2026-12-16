export default defineNuxtConfig({
	experimental: {
		typedPages: false,
	},
	modules: ['@nuxt/ui', '@vercel/analytics', 'nuxt-og-image'],
	css: ['~/assets/css/fonts-merged.css', '@comark/plugin-katex/katex.css', '~/assets/css/main.css'],
	compatibilityDate: '2026-04-24',
	site: {
		url: 'https://article.sh',
		name: 'Article.sh',
	},
	app: {
		head: {
			htmlAttrs: { lang: 'en' },
			meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
			link: [
				{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
				{ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
				{
					rel: 'stylesheet',
					href: 'https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400..800;1,400..800&family=Inter:ital,wght@0,400..700;1,400..700&family=Playfair+Display:ital,wght@0,500;0,600;1,400;1,500;1,600&family=JetBrains+Mono:wght@400;500&display=swap',
				},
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
  build: {
    transpile: ['@comark/vue'],
  },
	vite: {
		resolve: {
			dedupe: [
				'@tiptap/core',
				'@tiptap/pm',
				'prosemirror-state',
				'prosemirror-model',
				'prosemirror-view',
				'prosemirror-transform',
			],
		},
	},
})
