<script setup lang="ts">
import { ComarkRenderer } from '@comark/vue'
import { parse } from '@comark/vue/parse'
import highlight from 'comark/plugins/highlight'
import headings from 'comark/plugins/headings'
import security from 'comark/plugins/security'
import githubLight from '@shikijs/themes/github-light'
import githubDark from '@shikijs/themes/github-dark'
import { detectTitleDirection } from '../../../../utils/text-direction'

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

const plugins = [
  security(),
  highlight({
    themes: {
      light: githubLight,
      dark: githubDark,
    }
  }),
  headings({
    descriptionTag: 'blockquote'
  }),
]

const { data: tree } = await useAsyncData(
	() => `post-${postPath.value}`,
	() =>
		$fetch<string>(`/api/posts/${postPath.value}`, {
			headers: { Accept: 'text/markdown' },
		}).then((md) => parse(md, { plugins })),
	{ watch: [postPath] },
)

const when = computed(() => {
	if (!tree.value?.frontmatter?.createdAt) return ''
	return new Date(tree.value.frontmatter.createdAt).toLocaleString(undefined, { dateStyle: 'long' })
})
const rawTitle = computed(() => tree.value?.frontmatter?.title || tree.value?.meta?.title || '')
const rawDescription = computed(() => tree.value?.frontmatter?.description || tree.value?.meta?.description || '')
const author = computed(() => tree.value?.frontmatter?.author ?? '')
const postDir = computed<'ltr' | 'rtl'>(() => detectTitleDirection(rawTitle.value || ''))

const site = useSiteConfig()
const origin = computed(() => String(site.url || 'https://article.sh').replace(/\/+$/, ''))

const pageTitle = computed(() => {
	const t = rawTitle.value.trim()
	return t ? `${t}` : 'Article'
})

const canonicalUrl = computed(() => `${origin.value}${route.path.split('?')[0]}`)

const isoPublished = computed(() => {
	const raw = tree.value?.frontmatter?.createdAt
	if (!raw) return ''
	const d = new Date(raw)
	return Number.isNaN(d.getTime()) ? '' : d.toISOString()
})

const colorMode = useColorMode()

useSeoMeta({
	title: pageTitle,
	description: rawDescription,
	author: () => author.value || undefined,
	robots: () => (tree.value ? 'index,follow' : 'noindex,nofollow'),
	ogTitle: pageTitle,
	ogDescription: rawDescription,
	ogUrl: canonicalUrl,
	ogType: 'article',
	ogSiteName: 'Article.sh',
	ogLocale: 'en_US',
	articlePublishedTime: () => isoPublished.value || undefined,
	twitterCard: 'summary_large_image',
	twitterTitle: pageTitle,
	twitterDescription: rawDescription,
})

defineOgImage('BlogPost', {
	colorMode: () => (colorMode.value === 'dark' ? 'dark' : 'light'),
  title: () => rawTitle.value.trim() || 'Article.sh',
	description: rawDescription,
	author: () => author.value,
	date: () => when.value,
	category: 'Article.sh',
	tree: tree
})

useHead({
	link: [{ rel: 'canonical', href: canonicalUrl }],
})
</script>

<template>
	<article v-if="tree" class="article" :dir="postDir">
		<header>
			<h1
				class="mx-0 mt-0 mb-[var(--space-title-author)] font-[var(--font-display)] text-[4rem] leading-none font-extrabold tracking-[-0.028em] text-[var(--ui-text-highlighted)] dark:font-bold dark:tracking-[0.01em] rtl:!tracking-normal rtl:![font-family:Vazirmatn,var(--font-display)]"
			>
				{{ rawTitle }}
			</h1>
			<p
				class="mx-0 mt-0 mb-[var(--space-author-content)] font-[var(--font-body)] text-[0.92rem] leading-[1.45] text-[var(--ui-text-muted)]"
			>
				{{ author }}<span v-if="when"> · {{ when }}</span>
			</p>
		</header>
		<div class="article-body min-h-0 min-w-0" dir="auto">
			<div class="prose">
				<ComarkRenderer :tree="tree" />
			</div>
		</div>
	</article>
	<div v-else class="py-12 text-center text-[var(--ui-text-muted)]">
		<p>Not found.</p>
	</div>
</template>
