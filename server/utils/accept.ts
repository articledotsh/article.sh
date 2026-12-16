import type { H3Event } from 'h3'
import { getRequestHeader } from 'h3'

/** Matched case-insensitively against `User-Agent` for assistants, SDKs, and agent tooling */
const AI_AGENT_USER_AGENT_MARKERS = [
	'anthropic',
	'openai',
	'oai-sdk',
	'chatgpt',
	'gptbot',
	'claude',
	'cursor',
	'copilot',
	'perplexity',
	'cohere',
	'mistral',
	'gemini',
	'google-extended',
	'langchain',
	'llamaindex',
	'semantic-kernel',
	'ai-agent',
	'agents-sdk',
	'python-requests',
	'httpx/',
	'aiohttp',
	'node-fetch',
	'undici',
] as const

function mediaTypeOnly(part: string) {
	return (part.trim().split(';')[0] ?? '').trim().toLowerCase()
}

function isJsonMediaType(t: string) {
	return t === 'application/json' || (t.startsWith('application/') && t.endsWith('+json'))
}

function isMarkdownMediaType(t: string) {
	return t === 'text/markdown'
}

/**
 * First matching media type wins (RFC-style Accept list order).
 */
export function parseAcceptPreferredFormat(accept: string): 'json' | 'markdown' | null {
	const segments = accept.split(',')
	for (const raw of segments) {
		const t = mediaTypeOnly(raw)
		if (!t || t === '*/*') continue
		if (isJsonMediaType(t)) return 'json'
		if (isMarkdownMediaType(t)) return 'markdown'
	}
	return null
}

/** Legacy markdown negotiation via User-Agent (curl, wget, AI SDKs). Accept header wins elsewhere. */
export function prefersMarkdownViaUserAgent(event: H3Event): boolean {
	const ua = String(getRequestHeader(event, 'user-agent') ?? '').toLowerCase()

	if (ua.includes('curl')) return true
	if (ua.includes('wget')) return true

	return AI_AGENT_USER_AGENT_MARKERS.some((m) => ua.includes(m))
}
