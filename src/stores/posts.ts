import { customAlphabet } from 'nanoid'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

const idAlphabet = '23456789abcdefghjkmnpqrstuvwxyz'
const makeId = customAlphabet(idAlphabet, 6)

const STORAGE_KEY = 'tel-posts-v1'

export interface TelPost {
	id: string
	title: string
	author: string
	body: string
	createdAt: string
}

function loadMap(): Map<string, TelPost> {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return new Map()
		const arr: TelPost[] = JSON.parse(raw) as TelPost[]
		return new Map(arr.map((p) => [p.id, p]))
	} catch {
		return new Map()
	}
}

function saveMap(m: Map<string, TelPost>) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify([...m.values()]))
}

function slugifyTitle(title: string): string {
	const base = (title || 'untitled')
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^\p{Letter}\p{Number}]+/gu, '-')
		.replace(/^-+|-+$/g, '')
		.replace(/-{2,}/g, '-')
	return base || 'untitled'
}

export const usePostStore = defineStore('posts', () => {
	const posts = ref<Map<string, TelPost>>(loadMap())
	const list = computed(() => [...posts.value.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))

	watch(
		posts,
		(v) => {
			saveMap(v)
		},
		{ deep: true },
	)

	function getById(id: string): TelPost | undefined {
		return posts.value.get(id)
	}

	function createPost(input: Pick<TelPost, 'title' | 'author' | 'body'>): TelPost {
		const slugBase = slugifyTitle(input.title)
		let id = `${slugBase}_${makeId()}`
		while (posts.value.has(id)) {
			id = `${slugBase}_${makeId()}`
		}

		const post: TelPost = {
			id,
			...input,
			createdAt: new Date().toISOString(),
		}
		const next = new Map(posts.value)
		next.set(post.id, post)
		posts.value = next
		return post
	}

	return { posts, list, getById, createPost }
})
