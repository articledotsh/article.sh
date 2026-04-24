<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterView } from 'vue-router'
import { useDocumentDirStore } from './stores/documentDir'

const { effectiveDir } = storeToRefs(useDocumentDirStore())
</script>

<template>
	<div class="app">
		<main class="main" :dir="effectiveDir">
			<RouterView />
		</main>
	</div>
</template>
