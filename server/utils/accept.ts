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

export function wantsMarkdown(event: H3Event): boolean {
	const accept = String(getRequestHeader(event, 'accept') ?? '').toLowerCase()
	if (accept.includes('text/markdown')) return true

	const ua = String(getRequestHeader(event, 'user-agent') ?? '').toLowerCase()

	if (ua.includes('curl')) return true
	if (ua.includes('wget')) return true

	return AI_AGENT_USER_AGENT_MARKERS.some((m) => ua.includes(m))
}
