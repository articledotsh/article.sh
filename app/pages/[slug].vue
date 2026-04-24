<script setup lang="ts">
import { Comark } from '@comark/vue'
import security from 'comark/plugins/security'
import { detectTitleDirection } from '../utils/text-direction'

type PostDTO = {
	id: string
	title: string
	author: string
	createdAt: string
	body: string
}

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))

const { data: post } = await useAsyncData(
	() => `post-${slug.value}`,
	() => $fetch<PostDTO>(`/api/posts/${slug.value}`),
	{ watch: [slug] },
)

const when = computed(() => {
	if (!post.value?.createdAt) return ''
	return new Date(post.value.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
})
const postDir = computed<'ltr' | 'rtl'>(() => detectTitleDirection(post.value?.title || ''))

const plugins = [security()]
</script>

<template>
	<article v-if="post" class="article" :dir="postDir">
		<header>
			<h1>{{ post.title }}</h1>
			<p class="byline">{{ post.author }}<span v-if="when"> · {{ when }}</span></p>
		</header>
		<div class="prose">
			<Comark :markdown="post.body" :plugins="plugins" />
		</div>
	</article>
	<div v-else class="not-found">
		<p>Not found.</p>
	</div>
</template>
