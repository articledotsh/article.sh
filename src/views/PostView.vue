<script setup lang="ts">
import { Comark } from '@comark/vue'
import { computed, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import security from 'comark/plugins/security'
import { useDocumentDirStore } from '../stores/documentDir'
import { usePostStore } from '../stores/posts'

const route = useRoute()
const postStore = usePostStore()

const id = computed(() => String(route.params.id || ''))
const post = computed(() => postStore.getById(id.value))
const comarkPlugins = [security()]

const dirStore = useDocumentDirStore()
watch(
	() => post.value?.title,
	(t) => {
		dirStore.setTitleForDir(t ?? '')
	},
	{ immediate: true }
)

const when = computed(() => {
	if (!post.value) return ''
	return new Date(post.value.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
})
</script>

<template>
	<article v-if="post" class="article">
		<nav class="t-back" aria-label="Back">
			<RouterLink to="/">← all posts</RouterLink>
		</nav>
		<header>
			<h1>{{ post.title }}</h1>
			<p class="byline">
				<template v-if="when">{{ post.author }}<span class="sep"> · </span>{{ when }}</template>
				<template v-else>{{ post.author }}</template>
			</p>
		</header>
		<div class="prose">
			<Comark :markdown="post.body" :plugins="comarkPlugins" />
		</div>
		<p class="t-foot">
			<RouterLink to="/" class="t-link">new post</RouterLink>
		</p>
	</article>
	<div v-else class="not-found" role="status">
		<p>Not found on this device.</p>
		<p class="muted">Pages are stored only in the browser that created them.</p>
		<RouterLink to="/">new post</RouterLink>
	</div>
</template>
