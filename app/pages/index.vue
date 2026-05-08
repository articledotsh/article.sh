<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import type { EditorSuggestionMenuItem } from '@nuxt/ui'
import { createImageHandler } from '@nuxt/ui/utils/editor'
import { detectTitleDirection } from '../utils/text-direction'
import { nextTick, onBeforeUnmount, onMounted, unref, watch } from 'vue'

defineOgImage('NuxtSeo', {
	title: 'Article.sh',
	description:
		'Write and publish beautiful markdown articles with a fast, minimal editing experience.',
})

const site = useSiteConfig()

const homeDescription =
	'Article.sh is a distraction-free markdown editor for publishing beautiful articles with fast writing, image support, and clean typography.'
const homeOgDescription =
	'Write and publish beautiful markdown articles with a fast, minimal editing experience.'
const origin = computed(() => String(site.url || 'https://article.sh').replace(/\/+$/, ''))

useSeoMeta({
	title: 'Article.sh',
	description: homeDescription,
	robots: 'index,follow',
	ogSiteName: 'Article.sh',
	ogTitle: 'Article.sh',
	ogDescription: homeOgDescription,
	ogUrl: () => `${origin.value}/`,
	ogType: 'website',
	twitterCard: 'summary_large_image',
	twitterTitle: 'Article.sh',
	twitterDescription: homeOgDescription,
})

useHead({
	link: [{ rel: 'canonical', href: `${origin.value}/` }],
})

const defaultImageHandler = createImageHandler()
type TiptapEditor = Parameters<ReturnType<typeof createImageHandler>['execute']>[0]

type DocumentDirState =
	| { mode: 'auto' }
	| { mode: 'manual'; value: 'ltr' | 'rtl' }

const title = ref('')
const author = ref('')
const body = ref('')

/** Single source: auto follows the title; manual is a lock until title clears or matches auto. */
const documentDir = ref<DocumentDirState>({ mode: 'auto' })

const isMarkdownMode = ref(false)
const isPublishing = ref(false)
const publishError = ref('')
const DRAFT_STORAGE_KEY = 'tel:editor-draft:v1'

/** Static StarterKit fragment — keeps one TipTap extension graph (no reactive churn). */
const EDITOR_STARTER_KIT_DIR_AUTO = {
	paragraph: { HTMLAttributes: { dir: 'auto' as const } },
	heading: { HTMLAttributes: { dir: 'auto' as const } },
}

const canPublish = computed(() => title.value.trim().length > 0 || body.value.trim().length > 0)
const docDir = computed<'ltr' | 'rtl'>(() =>
	documentDir.value.mode === 'manual' ? documentDir.value.value : detectTitleDirection(title.value),
)
const isRtlMode = computed(() => docDir.value === 'rtl')

/** Auto: native `dir="auto"` on blocks via StarterKit; manual: `text-direction` + `unsetTextDirection`. */
const bodyEditorRef = ref<{ editor?: import('vue').ShallowRef<Editor | undefined> } | null>(null)

function applyTiptapTextDirection(ed: Editor, direction: 'ltr' | 'rtl') {
	if (ed.isDestroyed) return
	const to = ed.state.doc.content.size
	ed.commands.setTextDirection(direction, { from: 0, to: Math.max(0, to) })
}

function clearBodyTextDirection(ed: Editor) {
	if (ed.isDestroyed) return
	ed.commands.unsetTextDirection({ from: 0, to: ed.state.doc.content.size })
}

function getBodyTiptapEditor(): Editor | null {
	const inst = bodyEditorRef.value
	if (!inst?.editor) return null
	return unref(inst.editor) ?? null
}

let lastTiptapDirByInstance: { instanceId: string; dir: 'ltr' | 'rtl' } | null = null

function syncBodyEditorTextDir() {
	if (isMarkdownMode.value) {
		lastTiptapDirByInstance = null
		return
	}
	const ed = getBodyTiptapEditor()
	if (!ed || ed.isDestroyed) return

	if (documentDir.value.mode !== 'manual') {
		clearBodyTextDirection(ed)
		lastTiptapDirByInstance = null
		return
	}

	const dir = documentDir.value.value
	const key = { instanceId: ed.instanceId, dir }
	if (
		lastTiptapDirByInstance?.instanceId === key.instanceId &&
		lastTiptapDirByInstance?.dir === key.dir
	) {
		return
	}
	applyTiptapTextDirection(ed, dir)
	lastTiptapDirByInstance = key
}

watch(
	[
		() => documentDir.value.mode,
		() => (documentDir.value.mode === 'manual' ? docDir.value : '_'),
		isMarkdownMode,
		bodyEditorRef,
	],
	() => {
		nextTick(() => {
			syncBodyEditorTextDir()
		})
	},
	{ flush: 'post' },
)

type EditorDraft = {
	title: string
	author: string
	body: string
	documentDir: DocumentDirState
	isMarkdownMode: boolean
}

function isDirState(value: unknown): value is DocumentDirState {
	if (!value || typeof value !== 'object') return false
	const v = value as { mode?: unknown; value?: unknown }
	if (v.mode === 'auto') return true
	return v.mode === 'manual' && (v.value === 'ltr' || v.value === 'rtl')
}

/** After publish we clear storage and must not run `saveDraft` on unmount (would restore the draft). */
let suppressDraftSaveOnUnmount = false

function saveDraft() {
	if (!import.meta.client || suppressDraftSaveOnUnmount) return
	const payload: EditorDraft = {
		title: title.value,
		author: author.value,
		body: body.value,
		documentDir: documentDir.value,
		isMarkdownMode: isMarkdownMode.value,
	}
	localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload))
}

function clearStoredDraft() {
	if (!import.meta.client) return
	if (saveDraftTimer) {
		clearTimeout(saveDraftTimer)
		saveDraftTimer = null
	}
	localStorage.removeItem(DRAFT_STORAGE_KEY)
}

let saveDraftTimer: ReturnType<typeof setTimeout> | null = null

function scheduleDraftSave() {
	if (saveDraftTimer) clearTimeout(saveDraftTimer)
	saveDraftTimer = setTimeout(() => {
		saveDraft()
		saveDraftTimer = null
	}, 250)
}

watch([title, author, body, documentDir, isMarkdownMode], scheduleDraftSave)

onMounted(() => {
	if (!import.meta.client) return
	const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
	if (!raw) return
	try {
		const parsed = JSON.parse(raw) as Partial<EditorDraft>
		title.value = typeof parsed.title === 'string' ? parsed.title : ''
		author.value = typeof parsed.author === 'string' ? parsed.author : ''
		body.value = typeof parsed.body === 'string' ? parsed.body : ''
		documentDir.value = isDirState(parsed.documentDir) ? parsed.documentDir : { mode: 'auto' }
		isMarkdownMode.value = typeof parsed.isMarkdownMode === 'boolean' ? parsed.isMarkdownMode : false
	} catch {
		localStorage.removeItem(DRAFT_STORAGE_KEY)
	}
})

onBeforeUnmount(() => {
	if (saveDraftTimer) clearTimeout(saveDraftTimer)
	if (!suppressDraftSaveOnUnmount) saveDraft()
})

watch(title, (t) => {
	if (!t.trim()) {
		documentDir.value = { mode: 'auto' }
		return
	}
	const detected = detectTitleDirection(t)
	if (documentDir.value.mode === 'manual' && documentDir.value.value === detected) {
		documentDir.value = { mode: 'auto' }
	}
})

const imageUrlModalOpen = ref(false)
const imageUrlDraft = ref('')
const imageAltDraft = ref('')
const imageUrlReadonly = ref(false)
const imageModalMode = ref<'insert' | 'update' | 'updateAlt'>('insert')
const editorForImage = ref<TiptapEditor | null>(null)

const imageModalTitle = computed(() => {
	if (imageModalMode.value === 'updateAlt') return 'Image description (alt)'
	if (imageModalMode.value === 'update') return 'Update image'
	return 'Insert image'
})
const imageModalPrimaryLabel = computed(() =>
	imageModalMode.value === 'insert' ? 'Insert' : 'Save'
)

watch(imageUrlModalOpen, (open) => {
	if (!open) {
		imageUrlDraft.value = ''
		imageAltDraft.value = ''
		imageUrlReadonly.value = false
		imageModalMode.value = 'insert'
		editorForImage.value = null
	}
})

const editorImageHandlers = {
	image: {
		canExecute: (editor: TiptapEditor) => defaultImageHandler.canExecute(editor),
		execute: (editor: TiptapEditor, cmd?: { src?: string }) => {
			if (cmd?.src) return defaultImageHandler.execute(editor, cmd)
			imageModalMode.value = 'insert'
			imageUrlReadonly.value = false
			editorForImage.value = editor
			imageUrlModalOpen.value = true
			return editor.chain()
		},
		isActive: (editor: TiptapEditor) => defaultImageHandler.isActive(editor),
		isDisabled: (editor: TiptapEditor) => defaultImageHandler.isDisabled?.(editor) ?? false,
	},
}

function getImageToolbarItems(editor: TiptapEditor) {
	const attrs = editor.getAttributes('image') as { src?: string; alt?: string } | null
	const src = String(attrs?.src || '')
	const alt = String(attrs?.alt || '')
	const fill = (mode: 'update' | 'updateAlt') => {
		imageModalMode.value = mode
		imageUrlReadonly.value = mode === 'updateAlt'
		editorForImage.value = editor
		imageUrlDraft.value = src
		imageAltDraft.value = alt
		imageUrlModalOpen.value = true
	}
	return [
		[
			{
				icon: 'i-lucide-subtitles',
				tooltip: { text: 'Description (alt text)' },
				onClick: () => fill('updateAlt'),
			},
			{ icon: 'i-lucide-refresh-cw', tooltip: { text: 'Replace URL' }, onClick: () => fill('update') },
			{
				icon: 'i-lucide-download',
				disabled: !src,
				tooltip: { text: 'Open image' },
				onClick: () => src && window.open(src, '_blank', 'noopener,noreferrer'),
			},
		],
		[
			{
				icon: 'i-lucide-trash',
				tooltip: { text: 'Delete' },
				onClick: () => editor.chain().focus().deleteSelection().run(),
			},
		],
	]
}

function shouldShowImageBubble(p: { editor: TiptapEditor; view?: { hasFocus: () => boolean } }) {
	return !!p.view && p.editor.isEditable && p.editor.isActive('image') && p.view.hasFocus()
}

function confirmImageUrl(close: () => void) {
	const url = imageUrlDraft.value.trim()
	const alt = imageAltDraft.value.trim()
	const ed = editorForImage.value
	if (ed) {
		if (imageModalMode.value === 'insert' && url) {
			ed.chain().focus().setImage({ src: url, alt: alt || undefined }).run()
		} else if (url) {
			ed.chain().focus().updateAttributes('image', { src: url, alt: alt || null }).run()
		}
	}
	imageUrlModalOpen.value = false
	close()
}

const suggestionItems: EditorSuggestionMenuItem[][] = [
	[
		{ type: 'label', label: 'Text' },
		{ kind: 'paragraph', label: 'Paragraph', icon: 'i-lucide-type' },
		{ kind: 'heading', level: 2, label: 'Heading 2', icon: 'i-lucide-heading-2' },
		{ kind: 'heading', level: 3, label: 'Heading 3', icon: 'i-lucide-heading-3' },
		{ kind: 'heading', level: 4, label: 'Heading 4', icon: 'i-lucide-heading-4' },
	],
	[
		{ type: 'label', label: 'Lists' },
		{ kind: 'bulletList', label: 'Bullet List', icon: 'i-lucide-list' },
		{ kind: 'orderedList', label: 'Numbered List', icon: 'i-lucide-list-ordered' },
	],
	[
		{ type: 'label', label: 'Insert' },
		{ kind: 'image', label: 'Image', icon: 'i-lucide-image' },
		{ kind: 'blockquote', label: 'Blockquote', icon: 'i-lucide-text-quote' },
		{ kind: 'codeBlock', label: 'Code Block', icon: 'i-lucide-square-code' },
	],
]

const appendToBody = () => document.body

async function publish() {
	if (!canPublish.value) return
	isPublishing.value = true
	publishError.value = ''
	try {
		const json = await $fetch<{ slug: string; postPath?: string; url: string }>('/api/posts', {
			method: 'POST',
			body: {
				title: title.value.trim() || 'Untitled',
				author: author.value.trim() || 'Anonymous',
				body: body.value,
			},
		})
		suppressDraftSaveOnUnmount = true
		clearStoredDraft()
		await navigateTo(json.url || `/${json.postPath || json.slug}`, { external: true })
	} catch (error: unknown) {
		publishError.value =
			error instanceof Error ? error.message : 'Publish failed. Check server logs and GitHub env vars.'
	} finally {
		isPublishing.value = false
	}
}

function toggleRtlMode() {
	documentDir.value = {
		mode: 'manual',
		value: docDir.value === 'rtl' ? 'ltr' : 'rtl',
	}
}
</script>

<template>
	<div
		class="editor relative flex min-h-0 flex-1 flex-col items-stretch"
		:dir="docDir"
		:class="{
			'editor--body-force-rtl': documentDir.mode === 'manual' && docDir === 'rtl',
			'editor--body-force-ltr': documentDir.mode === 'manual' && docDir === 'ltr',
		}"
	>
		<div class="mb-[var(--space-author-content)] flex items-start gap-2.5">
			<div class="flex min-w-0 flex-1 flex-col items-stretch gap-[var(--space-title-author)] self-stretch">
				<UInput
					v-model="title"
					class="t-title-field"
					placeholder="Title"
					variant="none"
					:ui="{ base: '!p-0' }"
				/>
				<UInput
					v-model="author"
					class="t-author-field"
					placeholder="Your name"
					variant="none"
					:ui="{ base: '!p-0' }"
				/>
			</div>

			<div class="flex min-w-22 flex-col gap-1.5">
				<UButton
					color="neutral"
					variant="solid"
					class="w-full!"
					:disabled="!canPublish || isPublishing"
					:loading="isPublishing"
					block
					:ui="{
						base: 'inline-flex items-center justify-center !bg-black !text-white hover:!bg-neutral-800 shadow-none dark:!bg-white dark:!text-neutral-950 dark:hover:!bg-neutral-200',
					}"
					@click="publish"
				>
					PUBLISH
				</UButton>
				<p v-if="publishError" class="text-[0.72rem] leading-[1.2] text-error">{{ publishError }}</p>
				<div class="grid grid-cols-2 gap-1.5">
					<UButton
						color="neutral"
						variant="solid"
						size="xs"
						class="justify-center rounded-[0.2rem] border-0 text-[0.6rem] font-extrabold tracking-[0.06em] shadow-none"
						:class="
							isRtlMode
								? 'bg-neutral-500 text-white hover:bg-neutral-500 dark:bg-neutral-500'
								: 'bg-neutral-100 text-neutral-500 hover:bg-neutral-100 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800'
						"
						@click="toggleRtlMode"
					>
						RTL
					</UButton>
					<UButton
						color="neutral"
						variant="solid"
						size="xs"
						class="justify-center rounded-[0.2rem] border-0 text-[0.6rem] font-extrabold tracking-[0.06em] shadow-none"
						:class="
							isMarkdownMode
								? 'bg-neutral-500 text-white hover:bg-neutral-500 dark:bg-neutral-500'
								: 'bg-neutral-100 text-neutral-500 hover:bg-neutral-100 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800'
						"
						@click="isMarkdownMode = !isMarkdownMode"
					>
						MD
					</UButton>
				</div>
			</div>
		</div>

		<!-- `dir` isolated from masthead: LTR title must not force the TipTap root to LTR or mixed paragraphs break. -->
		<div
			class="editor-body flex min-h-0 flex-1 flex-col items-stretch"
			dir="auto"
		>
			<UEditor
				v-if="!isMarkdownMode"
				ref="bodyEditorRef"
				v-slot="{ editor }"
				v-model="body"
				class="t-body-field"
				content-type="markdown"
				:starter-kit="EDITOR_STARTER_KIT_DIR_AUTO"
				:text-direction="documentDir.mode === 'manual' ? docDir : undefined"
				:editor-props="{ attributes: { dir: documentDir.mode === 'manual' ? docDir : 'auto' } }"
				:placeholder="{
					placeholder: 'Your story… Type / for blocks, or add an image by URL',
					mode: 'firstLine',
				}"
				:handlers="editorImageHandlers"
				:mention="false"
				:ui="{ base: 'px-0!' }"
			>
				<UEditorDragHandle
					v-if="editor"
					:key="docDir"
					:editor="editor"
					:options="{ placement: docDir === 'rtl' ? 'right-start' : 'left-start' }"
				/>
				<UEditorSuggestionMenu v-if="editor" :editor="editor" :items="suggestionItems" :append-to="appendToBody" />
				<UEditorToolbar
					v-if="editor"
					:editor="editor"
					plugin-key="tel-image-bubble"
					layout="bubble"
					:items="getImageToolbarItems(editor)"
					:should-show="shouldShowImageBubble"
				/>
			</UEditor>

			<textarea
				v-else
				v-model="body"
				class="raw-markdown box-border w-full px-0"
				dir="auto"
				placeholder="Write raw markdown..."
				spellcheck="false"
			/>
		</div>

		<UModal v-model:open="imageUrlModalOpen" :title="imageModalTitle">
			<template #body="{ close }">
				<div class="image-modal-fields flex flex-col gap-2.5">
					<UInput
						v-model="imageUrlDraft"
						type="url"
						placeholder="https://example.com/photo.jpg"
						:readonly="imageUrlReadonly"
					/>
					<UInput
						v-model="imageAltDraft"
						placeholder="Description / alt (optional)"
						@keydown.enter.prevent="confirmImageUrl(close)"
					/>
				</div>
			</template>
			<template #footer="{ close }">
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="ghost" @click="imageUrlModalOpen = false; close()">Cancel</UButton>
					<UButton @click="confirmImageUrl(close)">{{ imageModalPrimaryLabel }}</UButton>
				</div>
			</template>
		</UModal>
	</div>
</template>
