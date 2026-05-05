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
		<ClientOnly>
  		<UButton
  			class="fixed right-3 top-3 z-60 inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-neutral-100 shadow-none backdrop-blur dark:bg-neutral-800"
  			:icon="colorModeIcon"
  			color="neutral"
  			variant="ghost"
  			size="xs"
  			:ui="{ base: 'inline-flex items-center justify-center p-0' }"
  			:aria-label="colorModeLabel"
  			:title="colorModeLabel"
  			@click="toggleColorMode"
  		/>
		</ClientOnly>
		<main class="mx-auto flex min-h-dvh w-full max-w-[732px] flex-col px-5 pb-10 pt-4 md:px-6">
			<NuxtPage />
		</main>
	</UApp>
</template>
