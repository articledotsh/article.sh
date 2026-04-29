import { createError } from 'h3'
import { createSign } from 'node:crypto'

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
const appId = () => required('GITHUB_APP_ID')
const appInstallationId = () => required('GITHUB_APP_INSTALLATION_ID')
const appPrivateKey = () => required('GITHUB_APP_PRIVATE_KEY')

const API_BASE = 'https://api.github.com'

let appTokenCache: { token: string; expiresAtMs: number } | null = null

function hasAnyAppAuthConfig() {
	return Boolean(
		process.env.GITHUB_APP_ID ||
			process.env.GITHUB_APP_INSTALLATION_ID ||
			process.env.GITHUB_APP_PRIVATE_KEY,
	)
}

function normalizePem(raw: string) {
	return raw.replace(/\\n/g, '\n').trim()
}

function base64url(input: Buffer | string) {
	return Buffer.from(input)
		.toString('base64')
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/g, '')
}

function signAppJwt() {
	const now = Math.floor(Date.now() / 1000)
	const header = { alg: 'RS256', typ: 'JWT' }
	const payload = {
		iat: now - 60,
		exp: now + 9 * 60,
		iss: appId(),
	}

	const encodedHeader = base64url(JSON.stringify(header))
	const encodedPayload = base64url(JSON.stringify(payload))
	const data = `${encodedHeader}.${encodedPayload}`
	const signer = createSign('RSA-SHA256')
	signer.update(data)
	signer.end()
	const signature = signer.sign(normalizePem(appPrivateKey()))
	return `${data}.${base64url(signature)}`
}

async function getAppInstallationToken() {
	const now = Date.now()
	if (appTokenCache && now < appTokenCache.expiresAtMs - 60_000) {
		return appTokenCache.token
	}

	const jwt = signAppJwt()
	const res = await fetch(`${API_BASE}/app/installations/${appInstallationId()}/access_tokens`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${jwt}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'tel-nitro',
		},
	})

	if (!res.ok) {
		const body = await res.text()
		throw new Error(`GitHub app token exchange failed: ${res.status} ${body}`)
	}

	const json = (await res.json()) as { token?: string; expires_at?: string }
	if (!json.token || !json.expires_at) {
		throw new Error('GitHub app token exchange returned incomplete payload')
	}
	appTokenCache = {
		token: json.token,
		expiresAtMs: new Date(json.expires_at).getTime(),
	}
	return json.token
}

async function authToken() {
	if (hasAnyAppAuthConfig()) {
		return getAppInstallationToken()
	}
	return required('GITHUB_TOKEN')
}

async function gh(path: string, init: RequestInit = {}) {
	const auth = await authToken()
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
	return `posts/${postPath}.md`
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
	const path = contentPath(postPath)
	const url = rawGithubUrl(path)
	const auth = await authToken()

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
