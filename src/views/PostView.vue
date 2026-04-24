<script setup lang="ts">
import { Comark } from '@comark/vue'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import security from 'comark/plugins/security'
import { useDocumentDirStore } from '../stores/documentDir'
import { usePostStore } from '../stores/posts'

const route = useRoute()
const postStore = usePostStore()

const id = computed(() => String(route.params.id || ''))
const post = computed(() => postStore.getById(id.value))
/** Comark (`comark` + `@comark/vue`) renders stored markdown; `security` sanitizes unsafe HTML/nodes. */
const comarkPlugins = [security()]

const dirStore = useDocumentDirStore()
watch(
	() => post.value?.title,
	(t) => {
		dirStore.setTitleForDir(t ?? '')
	},
	{ immediate: true }
)

/** Markdown from the post (Comark `markdown` prop expects a string). */
const postBodyMarkdown = computed(() => (post.value ? String(post.value.body ?? '') : ''))

const when = computed(() => {
	if (!post.value) return ''
	return new Date(post.value.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
})
</script>

<template>
	<article v-if="post" class="article">
		<header>
		{{post}}
			<h1>{{ post.title }}</h1>
			<p class="byline">
				<template v-if="when">{{ post.author }}<span class="sep"> · </span>{{ when }}</template>
				<template v-else>{{ post.author }}</template>
			</p>
		</header>
		<div class="prose">
			<Suspense>
				<Comark :markdown="postBodyMarkdown" :plugins="comarkPlugins" />
			</Suspense>
		</div>
	</article>
	<div v-else class="not-found" role="status">
		<p>Not found on this device.</p>
		<p class="muted">Pages are stored only in the browser that created them.</p>
	</div>
</template>
