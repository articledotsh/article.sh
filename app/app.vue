<script setup lang="ts">
const route = useRoute()
const colorMode = useColorMode()

const isDark = computed(() => colorMode.value === 'dark')
const colorModeIcon = computed(() => (isDark.value ? 'i-lucide-sun' : 'i-lucide-moon'))
const colorModeLabel = computed(() => (isDark.value ? 'Switch to light mode' : 'Switch to dark mode'))
const isWriteActive = computed(() => route.path === '/')

useHead(() => ({
	htmlAttrs: {
		lang: 'en',
	},
	meta: [
		{
			name: 'theme-color',
			content: isDark.value ? '#0b0c0c' : '#f8f6f1',
		},
	],
}))

function toggleColorMode() {
	colorMode.preference = isDark.value ? 'light' : 'dark'
}
</script>

<template>
	<UApp>
		<div class="site-frame">
			<a href="#main-content" class="skip-link">Skip to content</a>
			<header class="site-header">
				<div class="site-header-inner">
					<div class="site-header-left">
						<NuxtLink to="/" class="brand-wordmark" aria-label="Article.sh home" translate="no">
							<span>article</span><span class="brand-wordmark-dot">.</span><span class="brand-wordmark-tld">sh</span>
						</NuxtLink>
						<span class="site-header-divider" aria-hidden="true" />
						<nav aria-label="Primary">
							<NuxtLink
								to="/"
								class="site-nav-link"
								:class="{ 'site-nav-link--active': isWriteActive }"
								:aria-current="isWriteActive ? 'page' : undefined"
							>
								<UIcon name="i-lucide-pen-line" class="size-3.5" aria-hidden="true" />
								Write
							</NuxtLink>
						</nav>
					</div>
					<div class="site-header-right">
						<span class="site-header-tagline">Markdown in. Markdown out.</span>
						<ClientOnly>
							<button
								type="button"
								class="theme-toggle"
								:aria-label="colorModeLabel"
								:title="colorModeLabel"
								@click="toggleColorMode"
							>
								<UIcon :name="colorModeIcon" class="size-4" aria-hidden="true" />
							</button>
							<template #fallback>
								<span class="theme-toggle" aria-hidden="true" />
							</template>
						</ClientOnly>
					</div>
				</div>
			</header>
			<main id="main-content" class="site-main">
				<NuxtPage />
			</main>
		</div>
	</UApp>
</template>
