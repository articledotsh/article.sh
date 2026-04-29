import { createPrivateKey, createSign } from 'node:crypto'

const API_BASE = 'https://api.github.com'

function envRequired(name: string): string {
	const v = process.env[name]
	if (!v) throw new Error(`Missing env: ${name}`)
	return v
}

/** Handles `.env` `\n` escapes and optional wrapping quotes */
function normalizePem(raw: string) {
	let s = raw.replace(/\\n/g, '\n').trim()
	if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
		s = s.slice(1, -1).trim()
	}
	return s
}

function resolveAppPrivateKeyPem(): string {
	const b64 = process.env.GITHUB_APP_PRIVATE_KEY_BASE64?.trim()
	if (b64) {
		try {
			return Buffer.from(b64, 'base64').toString('utf8')
		} catch {
			throw new Error('GITHUB_APP_PRIVATE_KEY_BASE64 is not valid base64')
		}
	}
	return envRequired('GITHUB_APP_PRIVATE_KEY')
}

function loadRsaPrivateKeyForJwt(pemSource: string) {
	const pem = normalizePem(pemSource)
	if (!pem.includes('BEGIN') || !pem.includes('PRIVATE KEY')) {
		throw new Error(
			'GITHUB_APP_PRIVATE_KEY must include PEM headers (-----BEGIN … PRIVATE KEY-----). ' +
				'If your key is one line in .env, use literal \\n between lines or set GITHUB_APP_PRIVATE_KEY_BASE64.',
		)
	}
	try {
		return createPrivateKey({ key: pem, format: 'pem' })
	} catch (cause) {
		const hint =
			cause instanceof Error && cause.message.includes('DECODER')
				? ' OpenSSL could not decode this PEM — regenerate the key from GitHub App settings or store it as base64 (GITHUB_APP_PRIVATE_KEY_BASE64).'
				: ''
		throw new Error(`Invalid GitHub App private key PEM.${hint} (${cause instanceof Error ? cause.message : cause})`)
	}
}

function base64url(input: Buffer | string) {
	return Buffer.from(input)
		.toString('base64')
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/g, '')
}

function signAppJwt(appId: string, privateKeyPem: string) {
	const now = Math.floor(Date.now() / 1000)
	const header = { alg: 'RS256', typ: 'JWT' }
	const payload = {
		iat: now - 60,
		exp: now + 9 * 60,
		iss: appId,
	}

	const encodedHeader = base64url(JSON.stringify(header))
	const encodedPayload = base64url(JSON.stringify(payload))
	const data = `${encodedHeader}.${encodedPayload}`
	const key = loadRsaPrivateKeyForJwt(privateKeyPem)
	const signer = createSign('RSA-SHA256')
	signer.update(data)
	signer.end()
	const signature = signer.sign(key)
	return `${data}.${base64url(signature)}`
}

let appTokenCache: { token: string; expiresAtMs: number } | null = null

export function hasGithubAppAuth(): boolean {
	return Boolean(
		process.env.GITHUB_APP_ID &&
			process.env.GITHUB_APP_INSTALLATION_ID &&
			(process.env.GITHUB_APP_PRIVATE_KEY || process.env.GITHUB_APP_PRIVATE_KEY_BASE64),
	)
}

export async function getGithubInstallationAccessToken(): Promise<string> {
	const now = Date.now()
	if (appTokenCache && now < appTokenCache.expiresAtMs - 60_000) {
		return appTokenCache.token
	}

	const appId = envRequired('GITHUB_APP_ID')
	const installationId = envRequired('GITHUB_APP_INSTALLATION_ID')
	const privateKeyPem = resolveAppPrivateKeyPem()

	const jwt = signAppJwt(appId, privateKeyPem)
	const res = await fetch(`${API_BASE}/app/installations/${installationId}/access_tokens`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${jwt}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'article.sh',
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

/** PAT fallback when GitHub App env is incomplete */
export async function getGithubAuthToken(): Promise<string> {
	if (hasGithubAppAuth()) return getGithubInstallationAccessToken()
	return envRequired('GITHUB_TOKEN')
}
