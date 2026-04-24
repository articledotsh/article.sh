<script setup lang="ts">
import type { EditorSuggestionMenuItem } from '@nuxt/ui'
import { createImageHandler } from '@nuxt/ui/utils/editor'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useDocumentDirStore } from '../stores/documentDir'
import { usePostStore } from '../stores/posts'

const defaultImageHandler = createImageHandler()
type TiptapEditor = Parameters<ReturnType<typeof createImageHandler>['execute']>[0]

const imageUrlModalOpen = ref(false)
const imageUrlDraft = ref('')
const imageAltDraft = ref('')
/** `insert` = new image; `update` = change URL+alt; `updateAlt` = alt only (URL field read-only) */
const imageModalMode = ref<'insert' | 'update' | 'updateAlt'>('insert')
const imageUrlReadonly = ref(false)
const editorForImage = ref<TiptapEditor | null>(null)

const editorImageHandlers = {
	image: {
		canExecute: (editor: TiptapEditor) => defaultImageHandler.canExecute(editor),
		execute: (editor: TiptapEditor, cmd?: { src?: string }) => {
			if (cmd?.src) {
				return defaultImageHandler.execute(editor, cmd)
			}
			imageModalMode.value = 'insert'
			imageUrlReadonly.value = false
			editorForImage.value = editor
			imageUrlDraft.value = ''
			imageAltDraft.value = ''
			imageUrlModalOpen.value = true
			return editor.chain()
		},
		isActive: (editor: TiptapEditor) => defaultImageHandler.isActive(editor),
		isDisabled: (editor: TiptapEditor) => defaultImageHandler.isDisabled?.(editor) ?? false,
	},
}

watch(imageUrlModalOpen, (open) => {
	if (!open) {
		imageUrlDraft.value = ''
		imageAltDraft.value = ''
		editorForImage.value = null
		imageModalMode.value = 'insert'
		imageUrlReadonly.value = false
	}
})

const imageModalTitle = computed(() => {
	if (imageModalMode.value === 'updateAlt') return 'Image description (alt)'
	if (imageModalMode.value === 'update') return 'Update image'
	return 'Insert image'
})
const imageModalDescription = computed(() => {
	if (imageModalMode.value === 'updateAlt') {
		return 'Alt text helps screen readers and shows if the image fails to load. The address above stays the same.'
	}
	if (imageModalMode.value === 'update') {
		return 'Change the link and/or the description. Both are optional except the address.'
	}
	return 'Add the image address (required). You can add a short description (optional).'
})
const imageModalPrimaryLabel = computed(() => {
	if (imageModalMode.value === 'updateAlt' || imageModalMode.value === 'update') return 'Save'
	return 'Insert'
})

const imageToolbarPluginKey = 'tel-image-bubble'

function getImageToolbarItems(editor: TiptapEditor) {
	if (!editor || (editor as { isDestroyed?: boolean }).isDestroyed) {
		return []
	}
	const attrs = editor.getAttributes('image') as { src?: string; alt?: string } | null
	const src = attrs?.src as string | undefined
	const alt = attrs?.alt as string | undefined

	function fillModalFromImage(mode: 'update' | 'updateAlt') {
		imageModalMode.value = mode
		imageUrlReadonly.value = mode === 'updateAlt'
		editorForImage.value = editor
		imageUrlDraft.value = String(src ?? '')
		imageAltDraft.value = String(alt ?? '')
		imageUrlModalOpen.value = true
	}

	return [
		[
			{
				icon: 'i-lucide-download',
				disabled: !src,
				tooltip: { text: 'Open image' },
				onClick: () => {
					const u = editor.getAttributes('image')?.src
					if (u) window.open(String(u), '_blank', 'noopener,noreferrer')
				},
			},
			{
				icon: 'i-lucide-subtitles',
				tooltip: { text: 'Description (alt text)' },
				onClick: () => fillModalFromImage('updateAlt'),
			},
			{
				icon: 'i-lucide-refresh-cw',
				tooltip: { text: 'Replace URL' },
				onClick: () => fillModalFromImage('update'),
			},
		],
		[
			{
				icon: 'i-lucide-trash',
				tooltip: { text: 'Delete' },
				onClick: () => {
					editor.chain().focus().deleteSelection().run()
				},
			},
		],
	]
}

/**
 * TipTap 3 `shouldShow` receives `{ editor, view, state, from, to, element, oldState }`.
 * Never assume `view` is present (avoids hard-crashing the bubble plugin / editor).
 */
function shouldShowImageBubble(
	p: { editor: TiptapEditor; view?: { hasFocus: () => boolean } }
) {
	const ed = p.editor
	if (!ed || (ed as { isDestroyed?: boolean }).isDestroyed || !ed.isEditable) {
		return false
	}
	if (!p.view) {
		return false
	}
	try {
		return ed.isActive('image') && p.view.hasFocus()
	} catch {
		return false
	}
}

function confirmImageUrl(close: () => void) {
	const url = imageUrlDraft.value.trim()
	const alt = imageAltDraft.value.trim()
	const ed = editorForImage.value
	const mode = imageModalMode.value
	if (ed) {
		if (mode === 'insert' && url) {
			ed.chain()
				.focus()
				.setImage({ src: url, alt: alt || undefined })
				.run()
		} else if ((mode === 'update' || mode === 'updateAlt') && url) {
			ed.chain()
				.focus()
				.updateAttributes('image', {
					src: url,
					alt: alt || null,
				})
				.run()
		}
	}
	imageUrlModalOpen.value = false
	close()
}

function cancelImageUrl(close: () => void) {
	imageUrlModalOpen.value = false
	close()
}

const router = useRouter()
const postStore = usePostStore()
const { list } = storeToRefs(postStore)
const dirStore = useDocumentDirStore()
const { effectiveDir } = storeToRefs(dirStore)

const title = ref('')
const author = ref('')
const body = ref('')

const canPublish = computed(() => title.value.trim().length > 0 || body.value.trim().length > 0)
const isRtlMode = computed(() => effectiveDir.value === 'rtl')
const isMarkdownMode = ref(false)

function toggleMarkdownMode() {
	isMarkdownMode.value = !isMarkdownMode.value
}

watch(
	title,
	(t) => {
		dirStore.setTitleForDir(t)
	},
	{ immediate: true }
)

/** No chip padding; Nuxt UI text tokens for light + dark (no fixed gray-800) */
const titleUi = {
	root: 'block w-full p-0 m-0',
	base: [
		'!px-0 !py-0 w-full !min-h-0 !rounded-none',
		'!bg-transparent !shadow-none !ring-0',
		'hover:!bg-transparent focus:!bg-transparent',
		'border-0 focus:outline-none',
		'text-highlighted placeholder:text-dimmed',
	].join(' '),
}
const authorUi = {
	root: 'block w-full p-0 m-0',
	base: [
		'!px-0 !py-0 w-full !min-h-0 !rounded-none',
		'!bg-transparent !shadow-none !ring-0',
		'hover:!bg-transparent focus:!bg-transparent',
		'border-0 focus:outline-none',
		'text-muted placeholder:text-dimmed',
	].join(' '),
}
/** Nuxt UEditor: semantic body color + ProseMirror matches theme in dark */
const editorUi = {
	root: 'w-full !ring-0 !p-0 !m-0 !bg-transparent',
	content: 'min-h-[50vh] w-full !ring-0 !p-0 !m-0',
	base: [
		'w-full !p-0 !m-0 !px-0 !py-0 !sm:px-0 min-h-[50vh] outline-none !ring-0 !shadow-none !bg-transparent',
		'!text-[1.1rem] !leading-[1.75] text-highlighted placeholder:text-dimmed',
		'[font-family:var(--font-magazine)]',
		'[&_.ProseMirror]:text-highlighted',
		'[&_.ProseMirror]:min-h-[min(56vh,520px)]',
		'selection:bg-primary/20',
	].join(' '),
}

/** Slash command menu (see https://ui.nuxt.com/docs/components/editor-suggestion-menu) */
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
		{ kind: 'horizontalRule', label: 'Divider', icon: 'i-lucide-separator-horizontal' },
	],
]

const appendToBody = () => document.body

function publish() {
	if (!canPublish.value) return
	const payload = {
		title: title.value.trim() || 'Untitled',
		author: author.value.trim() || 'Anonymous',
		body: body.value,
	}

	void (async () => {
		const res = await fetch('/api/posts', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload),
		})
		if (!res.ok) {
			const txt = await res.text()
			throw new Error(`Publish failed (${res.status}): ${txt}`)
		}
		const json = (await res.json()) as { slug: string; url: string }
		await router.push(json.url || `/${json.slug}`)
	})()
}

function formatTime(iso: string) {
	return new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
}
</script>

<template>
	<div class="editor" :dir="effectiveDir">
		<div class="editor-masthead">
			<div class="editor-masthead-main">
				<UInput
					v-model="title"
					class="t-editor-field t-title-field w-full"
					placeholder="Title"
					autocomplete="off"
					variant="none"
					:ui="titleUi"
				/>
				<UInput
					v-model="author"
					class="t-editor-field t-author-field w-full"
					placeholder="Your name"
					autocomplete="name"
					variant="none"
					:ui="authorUi"
				/>
			</div>
			<div class="editor-masthead-actions" aria-label="Publish and editor mode controls">
				<UButton
					class="editor-publish !w-full !shrink-0"
					:disabled="!canPublish"
					color="neutral"
					variant="outline"
					:ui="{
						base: '!rounded-full !px-3.5 !py-2 !text-[0.72rem] !font-extrabold !tracking-wider !ring-1 !ring-gray-900 !text-gray-900 !bg-white hover:!bg-gray-50 !justify-center',
					}"
					@click="publish"
				>
					PUBLISH
				</UButton>
				<div class="editor-toggle-row">
					<button
						type="button"
						class="mode-toggle"
						:class="{ 'is-on': isRtlMode }"
						aria-label="Toggle right-to-left direction"
						@click="dirStore.toggleDirection"
					>
						RTL
					</button>
					<button
						type="button"
						class="mode-toggle"
						:class="{ 'is-on': isMarkdownMode }"
						aria-label="Toggle raw markdown mode"
						@click="toggleMarkdownMode"
					>
						MD
					</button>
				</div>
			</div>
		</div>
		<UEditor
			v-if="!isMarkdownMode"
			v-slot="{ editor }"
			v-model="body"
			class="t-editor-field t-body-field w-full"
			content-type="markdown"
			:placeholder="{
				placeholder: 'Your story… Type / for blocks, or add an image by URL',
				mode: 'firstLine',
			}"
			:handlers="editorImageHandlers"
			:mention="false"
			:ui="editorUi"
		>
			<UEditorDragHandle
			v-if="editor" :editor="editor"
			:key="effectiveDir"
			:options="{ placement: effectiveDir === 'rtl' ? 'right-start' : 'left-start' }"
		 />
			<UEditorSuggestionMenu
				v-if="editor"
				:editor="editor"
				:items="suggestionItems"
				:append-to="appendToBody"
			/>
			<UEditorToolbar
				v-if="editor"
				:editor="editor"
				:plugin-key="imageToolbarPluginKey"
				layout="bubble"
				:items="getImageToolbarItems(editor)"
				:should-show="shouldShowImageBubble"
			/>
		</UEditor>
		<textarea
			v-else
			v-model="body"
			class="t-editor-field t-body-field raw-markdown"
			placeholder="Write raw markdown..."
			spellcheck="false"
		/>

		<UModal
			v-model:open="imageUrlModalOpen"
			:title="imageModalTitle"
			:description="imageModalDescription"
		>
			<template #body="{ close }">
				<div class="image-modal-fields flex w-full flex-col gap-2.5">
					<UInput
						v-model="imageUrlDraft"
						type="url"
						placeholder="https://example.com/photo.jpg"
						variant="outline"
						class="w-full"
						:readonly="imageUrlReadonly"
						:autofocus="!imageUrlReadonly"
					/>
					<UInput
						v-model="imageAltDraft"
						placeholder="Description / alt (optional)"
						variant="outline"
						class="w-full"
						:autofocus="imageUrlReadonly"
						@keydown.enter.prevent="confirmImageUrl(close)"
					/>
				</div>
			</template>
			<template #footer="{ close }">
				<div class="flex w-full flex-wrap items-center justify-end gap-2">
					<UButton color="neutral" variant="ghost" @click="cancelImageUrl(close)">Cancel</UButton>
					<UButton @click="confirmImageUrl(close)">{{ imageModalPrimaryLabel }}</UButton>
				</div>
			</template>
		</UModal>

		<section v-if="list.length" class="recent">
			<p>Recent</p>
			<ul>
				<li v-for="p in list" :key="p.id">
					<RouterLink :to="{ name: 'post', params: { id: p.id } }">
						{{ p.title || 'Untitled' }}<span class="sub">{{ formatTime(p.createdAt) }}</span>
					</RouterLink>
				</li>
			</ul>
		</section>
	</div>
</template>
