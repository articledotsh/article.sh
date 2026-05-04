import { createError } from 'h3'
import { getGithubAuthToken } from './github-app-token'

function required(name: string) {
	const v = process.env[name]
	if (!v) {
		throw createError({ statusCode: 500, statusMessage: `Missing env: ${name}` })
	}
	return v
}

const org = () => required('GITHUB_ORG')
const repo = () => required('GITHUB_REPO')
const branch = () => process.env.GITHUB_BRANCH || 'main'

/** Matches sync script: unset or empty → markdown lives at repo root as `{postPath}.md`. */
function articlesPrefix() {
	return (process.env.GITHUB_ARTICLES_PREFIX ?? '').replace(/^\/+|\/+$/g, '')
}

const API_BASE = 'https://api.github.com'

async function gh(path: string, init: RequestInit = {}) {
	const auth = await getGithubAuthToken()
	return fetch(`${API_BASE}${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${auth}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'article.sh',
			...(init.headers || {}),
		},
	})
}

function contentPath(postPath: string) {
	const base = `${postPath}.md`
	const pre = articlesPrefix()
	return pre ? `${pre}/${base}` : base
}

/** CDN GET — fast, does not use REST quota; works with Bearer PAT for private repos */
function rawGithubUrl(filePath: string) {
	const parts = filePath.split('/').map(encodeURIComponent)
	return `https://raw.githubusercontent.com/${encodeURIComponent(org())}/${encodeURIComponent(repo())}/${encodeURIComponent(branch())}/${parts.join('/')}`
}

async function readPostMarkdownFromApi(postPath: string): Promise<string | null> {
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

/**
 * Prefer raw.githubusercontent.com (CDN), fall back to Contents API on failure.
 * Raw avoids REST rate limits for reads when available; API handles edge cases and outages.
 */
export async function readPostMarkdown(postPath: string): Promise<string | null> {
  if (postPath === `2026/04/29/demo`) {
    return `
> [!WARNING]
> This is a demo post.

- [x] Done
- [ ] TODO


`
  }
	const path = contentPath(postPath)
	const url = rawGithubUrl(path)
	const auth = await getGithubAuthToken()

	let res: Response
	try {
		res = await fetch(url, {
			headers: {
				Authorization: `Bearer ${auth}`,
				Accept: 'text/plain,text/markdown,*/*',
				'User-Agent': 'article.sh',
			},
		})
	} catch {
		return readPostMarkdownFromApi(postPath)
	}

	if (res.status === 404) return null

	if (res.ok) return res.text()

	return readPostMarkdownFromApi(postPath)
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
