<script setup lang="ts">
import type { EditorSuggestionMenuItem } from '@nuxt/ui'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useDocumentDirStore } from '../stores/documentDir'
import { usePostStore } from '../stores/posts'

const router = useRouter()
const postStore = usePostStore()
const { list } = storeToRefs(postStore)
const dirStore = useDocumentDirStore()
const { effectiveDir } = storeToRefs(dirStore)

const title = ref('')
const author = ref('')
const body = ref('')

const canPublish = computed(() => title.value.trim().length > 0 || body.value.trim().length > 0)

const dirLabel = computed(() => (effectiveDir.value === 'rtl' ? 'RTL' : 'LTR'))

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
		{ kind: 'blockquote', label: 'Blockquote', icon: 'i-lucide-text-quote' },
		{ kind: 'codeBlock', label: 'Code Block', icon: 'i-lucide-square-code' },
		{ kind: 'horizontalRule', label: 'Divider', icon: 'i-lucide-separator-horizontal' },
	],
]

const appendToBody = () => document.body

function publish() {
	if (!canPublish.value) return
	const post = postStore.createPost({
		title: title.value.trim() || 'Untitled',
		author: author.value.trim() || 'Anonymous',
		body: body.value,
	})
	void router.push({ name: 'post', params: { id: post.id } })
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
			<div class="editor-masthead-actions" aria-label="Publish and text direction">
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
				<button
					type="button"
					class="dir-toggle"
					:aria-label="`Text direction: ${dirLabel} — click to switch`"
					@click="dirStore.toggleDirection"
				>
					{{ dirLabel }}
				</button>
			</div>
		</div>
		<UEditor
			v-slot="{ editor }"
			v-model="body"
			class="t-editor-field t-body-field w-full"
			content-type="markdown"
			:placeholder="{
				placeholder: 'Your story… Type / for blocks',
				mode: 'firstLine',
			}"
			:image="false"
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
		</UEditor>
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
