<script setup lang="ts">
useHead({
	title: 'Tel',
	meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
	link: [
		{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
		{ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
		{
			rel: 'stylesheet',
			href: 'https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Vazirmatn:wght@100..900&display=swap',
		},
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
