<script setup lang="ts">
useHead({
	title: 'Tel',
	meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
	link: [
		{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
		{ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
	],
})
</script>

<template>
	<UApp>
		<main class="main-wrap">
			<NuxtPage />
		</main>
	</UApp>
</template>
