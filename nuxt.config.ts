export default defineNuxtConfig({
	modules: ['@nuxt/ui'],
	css: ['~/assets/css/fonts-merged.css', '~/assets/css/main.css'],
	compatibilityDate: '2026-04-24',
	nitro: {
		serverDir: 'server',
	},
	ui: {
		prose: true
	}
})
