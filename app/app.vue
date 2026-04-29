<script setup lang="ts">
const colorMode = useColorMode()

const isDark = computed(() => colorMode.value === 'dark')
const colorModeIcon = computed(() => (isDark.value ? 'i-lucide-sun' : 'i-lucide-moon'))
const colorModeLabel = computed(() => (isDark.value ? 'Switch to light mode' : 'Switch to dark mode'))

function toggleColorMode() {
	colorMode.preference = isDark.value ? 'light' : 'dark'
}
</script>

<template>
	<UApp>
		<UButton
			class="theme-toggle-fixed"
			:icon="colorModeIcon"
			color="neutral"
			variant="ghost"
			size="xs"
			:aria-label="colorModeLabel"
			:title="colorModeLabel"
			@click="toggleColorMode"
		/>
		<main class="main-wrap">
			<NuxtPage />
		</main>
	</UApp>
</template>
