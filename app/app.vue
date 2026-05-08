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
		<div class="flex min-h-dvh flex-col">
			<header class="sticky top-0 z-50 w-full bg-[var(--ui-bg)] text-[var(--ui-text)]">
				<div
					class="mx-auto flex h-8 max-w-[732px] items-center justify-between gap-3 px-5 md:h-7 md:px-6"
				>
					<nav
						class="flex min-w-0 flex-wrap items-center gap-x-2 text-[11px] leading-tight md:text-[12px] md:leading-none [font-family:var(--font-ui)]"
						aria-label="Primary"
					>
						<NuxtLink
							to="/"
							class="shrink-0 font-semibold text-[var(--ui-text-highlighted)] hover:underline"
						>
							Article.sh
						</NuxtLink>
						<span class="shrink-0 text-[var(--ui-text-dimmed)]" aria-hidden="true">|</span>
						<NuxtLink to="/" class="shrink-0 text-[var(--ui-text-toned)] hover:underline">
							Write
						</NuxtLink>
					</nav>
					<ClientOnly>
						<UButton
							class="inline-flex h-7 w-7 shrink-0 items-center justify-center !rounded-sm border-0 !bg-transparent !text-[var(--ui-text)] shadow-none hover:!bg-[var(--ui-border-muted)]"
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
				</div>
			</header>
			<main
				class="mx-auto flex w-full max-w-[732px] flex-1 flex-col px-5 pb-10 pt-3 md:px-6 md:pt-4"
			>
				<NuxtPage />
			</main>
		</div>
	</UApp>
</template>
