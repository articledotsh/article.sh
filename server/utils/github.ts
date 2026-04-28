import { createError } from 'h3'

function required(name: string) {
	const v = process.env[name]
	if (!v) {
		throw createError({ statusCode: 500, statusMessage: `Missing env: ${name}` })
	}
	return v
}

const token = () => required('GITHUB_TOKEN')
const org = () => required('GITHUB_ORG')
const repo = () => required('GITHUB_REPO')
const branch = () => process.env.GITHUB_BRANCH || 'main'

const API_BASE = 'https://api.github.com'

async function gh(path: string, init: RequestInit = {}) {
	return fetch(`${API_BASE}${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${token()}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'tel-nitro',
			...(init.headers || {}),
		},
	})
}

function contentPath(postPath: string) {
	return `posts/${postPath}.md`
}

export async function readPostMarkdown(postPath: string): Promise<string | null> {
	const path = contentPath(postPath)
	const encoded = encodeURIComponent(path)
	const res = await gh(`/repos/${org()}/${repo()}/contents/${encoded}?ref=${branch()}`)

	if (res.status === 404) return null
	if (!res.ok) {
		throw new Error(`GitHub read failed: ${res.status}`)
	}

	const json = (await res.json()) as { content?: string; encoding?: string }
	if (!json.content) return null
	if (json.encoding !== 'base64') {
		throw new Error(`Unexpected encoding from GitHub: ${json.encoding}`)
	}

	return Buffer.from(json.content, 'base64').toString('utf8')
}

export async function writePostMarkdown(args: { postPath: string; markdown: string }) {
	const path = contentPath(args.postPath)
	const encoded = encodeURIComponent(path)
	const content = Buffer.from(args.markdown, 'utf8').toString('base64')

	const res = await gh(`/repos/${org()}/${repo()}/contents/${encoded}`, {
		method: 'PUT',
		body: JSON.stringify({
			message: `create post: ${args.postPath}`,
			content,
			branch: branch(),
		}),
	})

	if (res.status === 422) {
		throw createError({ statusCode: 409, statusMessage: 'Slug conflict' })
	}
	if (!res.ok) {
		const body = await res.text()
		throw new Error(`GitHub write failed: ${res.status} ${body}`)
	}
}
