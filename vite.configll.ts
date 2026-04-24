import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { nitro } from 'nitro/vite'

export default defineConfig({
	plugins: [
		vue(),
		ui({
			colorMode: false,
			prose: true,
		}),
		nitro(),
	],
	nitro: {
		serverDir: './server',
	},
})
