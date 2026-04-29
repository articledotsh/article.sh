<script setup lang="ts">
import { Comark } from '@comark/vue'
import highlight from 'comark/plugins/highlight'
import security from 'comark/plugins/security'
import githubLight from '@shikijs/themes/github-light'
import githubDark from '@shikijs/themes/github-dark'
import { detectTitleDirection } from '../../../../utils/text-direction'

type PostDTO = {
	id: string
	path: string
	title: string
	author: string
	createdAt: string
	body: string
}

const route = useRoute()

function normalizeSlugSegment(raw: string) {
	const s = String(raw || '')
	const lower = s.toLowerCase()
	if (lower.endsWith('.json')) return s.slice(0, -'.json'.length)
	if (lower.endsWith('.md')) return s.slice(0, -'.md'.length)
	return s
}

const postPath = computed(() => {
	const year = String(route.params.year || '')
	const month = String(route.params.month || '')
	const day = String(route.params.day || '')
	const slug = normalizeSlugSegment(String(route.params.slug || ''))
	return `${year}/${month}/${day}/${slug}`
})

const { data: post } = await useAsyncData(
	() => `post-${postPath.value}`,
	() => $fetch<PostDTO>(`/api/posts/${postPath.value}`),
	{ watch: [postPath] },
)

const when = computed(() => {
	if (!post.value?.createdAt) return ''
	return new Date(post.value.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
})
const postDir = computed<'ltr' | 'rtl'>(() => detectTitleDirection(post.value?.title || ''))

const plugins = [
  security(),
  highlight({
    themes: {
      light: githubLight,
      dark: githubDark,
    }
  }),
]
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
