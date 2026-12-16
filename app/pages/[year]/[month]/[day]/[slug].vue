<script setup lang="ts">
import { parseMarkdown } from '@comark/vue/parse'
import highlight from '@comark/plugin-shiki'
import headings from 'comark/plugins/title-description'
import security from 'comark/plugins/security'
import math from '@comark/plugin-katex'
import githubLight from '@shikijs/themes/github-light'
import githubDark from '@shikijs/themes/github-dark'
import { detectTitleDirection } from '../../../../utils/text-direction'
import { resolveArticleDescription } from '../../../../utils/seo-description'
import { markdownReadingMinutes } from '../../../../utils/text-stats'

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
	math(),
	security(),
	highlight({
		themes: {
			light: githubLight,
			dark: githubDark,
		},
	}),
	headings({
		descriptionTag: 'blockquote',
	}),
]

const { data } = await useAsyncData(
	() => `post-${postPath.value}`,
	async () => {
		const markdown = await $fetch<string>(`/api/posts/${postPath.value}`, {
			headers: { Accept: 'text/markdown' },
		})
		const tree = await parseMarkdown(markdown, { plugins })
		return { tree, markdown }
	},
	{ watch: [postPath] },
)

const tree = computed(() => data.value?.tree)
const rawMarkdown = computed(() => data.value?.markdown ?? '')

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
	dateStyle: 'long',
	timeZone: 'UTC',
})

const when = computed(() => {
	const raw = tree.value?.frontmatter?.createdAt
	if (!raw) return ''
	const date = new Date(raw)
	return Number.isNaN(date.getTime()) ? '' : longDateFormatter.format(date)
})
const rawTitle = computed(() => tree.value?.frontmatter?.title || tree.value?.meta?.title || '')
const rawDescription = computed(() => tree.value?.frontmatter?.description || tree.value?.meta?.description || '')
const author = computed(() => tree.value?.frontmatter?.author ?? '')
const authorName = computed(() => author.value.trim() || 'Anonymous')
const authorInitial = computed(() => {
	const first = Array.from(authorName.value.trim())[0] || 'A'
	return String(first).toUpperCase()
})
const postDir = computed<'ltr' | 'rtl'>(() => detectTitleDirection(rawTitle.value || ''))
const readingTime = computed(() => markdownReadingMinutes(rawMarkdown.value))

const site = useSiteConfig()
const origin = computed(() => String(site.url || 'https://article.sh').replace(/\/+$/, ''))

const pageTitle = computed(() => {
	const t = rawTitle.value.trim()
	return t ? `${t}` : 'Article'
})

const seoDescription = computed(() =>
	resolveArticleDescription(rawDescription.value, tree.value, pageTitle.value),
)

const canonicalUrl = computed(() => `${origin.value}${route.path.split('?')[0]}`)
const markdownHref = computed(() => `${route.path}.md`)
const jsonHref = computed(() => `${route.path}.json`)

const isoPublished = computed(() => {
	const raw = tree.value?.frontmatter?.createdAt
	if (!raw) return ''
	const d = new Date(raw)
	return Number.isNaN(d.getTime()) ? '' : d.toISOString()
})

const colorMode = useColorMode()

const ogImageProps = {
	colorMode: () => (colorMode.value === 'dark' ? 'dark' : 'light'),
	title: () => rawTitle.value.trim() || 'Article.sh',
	description: () => seoDescription.value,
	author: () => author.value,
	date: () => when.value,
	category: 'Article.sh',
}

useArticleSeo({
	title: pageTitle,
	description: seoDescription,
	url: canonicalUrl,
	ogType: 'article',
	robots: computed(() => (tree.value ? 'index,follow' : 'noindex,nofollow')),
	author: () => author.value || undefined,
	articlePublishedTime: () => isoPublished.value || undefined,
	ogImageComponent: 'BlogPost',
	ogImageProps,
})

const readingProgress = ref(0)
const copied = ref(false)
const canNativeShare = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
let progressFrame = 0

function updateReadingProgress() {
	progressFrame = 0
	const scrollable = document.documentElement.scrollHeight - window.innerHeight
	readingProgress.value =
		scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
}

function scheduleReadingProgress() {
	if (progressFrame) return
	progressFrame = requestAnimationFrame(updateReadingProgress)
}

onMounted(() => {
	canNativeShare.value = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
	updateReadingProgress()
	window.addEventListener('scroll', scheduleReadingProgress, { passive: true })
	window.addEventListener('resize', scheduleReadingProgress, { passive: true })
})

onBeforeUnmount(() => {
	if (progressFrame) cancelAnimationFrame(progressFrame)
	if (copiedTimer) clearTimeout(copiedTimer)
	window.removeEventListener('scroll', scheduleReadingProgress)
	window.removeEventListener('resize', scheduleReadingProgress)
})

watch(postPath, () => {
	nextTick(updateReadingProgress)
})

async function writeToClipboard(text: string) {
	if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
		try {
			await navigator.clipboard.writeText(text)
			return true
		} catch {
			// Fall through to legacy copy path when clipboard permission is denied.
		}
	}
	const field = document.createElement('textarea')
	field.value = text
	field.setAttribute('readonly', '')
	field.style.position = 'fixed'
	field.style.opacity = '0'
	document.body.appendChild(field)
	field.select()
	let ok = false
	try {
		ok = document.execCommand('copy')
	} catch {
		ok = false
	}
	field.remove()
	return ok
}

async function copyLink() {
	if (!(await writeToClipboard(canonicalUrl.value))) return
	copied.value = true
	if (copiedTimer) clearTimeout(copiedTimer)
	copiedTimer = setTimeout(() => {
		copied.value = false
		copiedTimer = null
	}, 1800)
}

async function shareArticle() {
	if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
		try {
			await navigator.share({ title: pageTitle.value, url: canonicalUrl.value })
			return
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return
		}
	}
	await copyLink()
}
</script>

<template>
	<div v-if="tree" class="article-page">
		<div class="reading-progress" aria-hidden="true" :dir="postDir">
			<span :style="{ transform: `scaleX(${readingProgress})` }" />
		</div>

		<article class="article" :dir="postDir">
			<header class="article-header">
				<h1 class="article-title">{{ rawTitle || 'Untitled' }}</h1>
				<p v-if="rawDescription" class="article-deck">{{ rawDescription }}</p>

				<div class="article-byline">
					<div class="article-author">
						<span class="author-avatar" aria-hidden="true">{{ authorInitial }}</span>
						<div class="article-author-text">
							<span class="author-name">{{ authorName }}</span>
							<span class="byline-meta">
								<time v-if="when" :datetime="isoPublished || undefined">{{ when }}</time>
								<span v-if="when && readingTime" class="byline-separator" aria-hidden="true">·</span>
								<span v-if="readingTime">{{ readingTime }} min read</span>
							</span>
						</div>
					</div>

					<div class="article-actions">
						<button
							type="button"
							class="article-action"
							:aria-label="copied ? 'Article link copied' : 'Copy article link'"
							@click="copyLink"
						>
							<UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-link-2'" class="size-3.5" aria-hidden="true" />
							<span>{{ copied ? 'Copied' : 'Copy Link' }}</span>
						</button>
						<button
							v-if="canNativeShare"
							type="button"
							class="article-action article-action--icon"
							aria-label="Share article"
							title="Share article"
							@click="shareArticle"
						>
							<UIcon name="i-lucide-share-2" class="size-3.5" aria-hidden="true" />
						</button>
					</div>
					<span class="sr-only" role="status">{{ copied ? 'Article link copied to clipboard.' : '' }}</span>
				</div>
			</header>

			<div class="article-body min-h-0 min-w-0" dir="auto">
				<div class="prose">
					<Renderer :value="tree" />
				</div>
			</div>

			<footer class="article-footer">
				<NuxtLink to="/" class="article-footer-brand">
					<span class="footer-brand-dot" aria-hidden="true" />
					<span>Published with <span translate="no">article.sh</span></span>
				</NuxtLink>
				<div class="article-footer-links">
					<a :href="markdownHref" class="article-footer-link">Markdown</a>
					<a :href="jsonHref" class="article-footer-link">JSON</a>
					<NuxtLink to="/" class="article-footer-link article-footer-link--primary">
						Write Yours <span aria-hidden="true">→</span>
					</NuxtLink>
				</div>
			</footer>
		</article>
	</div>

	<div v-else class="article-missing">
		<h1 class="article-missing-title">Article Not Found</h1>
		<p class="article-missing-text">The story may have moved, or the link is incomplete.</p>
		<NuxtLink to="/" class="article-footer-link article-footer-link--primary">Start Writing</NuxtLink>
	</div>
</template>
