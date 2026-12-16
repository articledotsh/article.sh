import { createError, defineEventHandler, getRequestHeader, setResponseHeader, type H3Event } from 'h3'
import { parseAcceptPreferredFormat, prefersMarkdownViaUserAgent } from '../utils/accept'
import { loadPostDto } from '../utils/post-dto'
import { readPostMarkdown } from '../utils/github'

function negotiateRootFormat(event: H3Event): 'markdown' | 'json' | null {
	const accept = String(getRequestHeader(event, 'accept') ?? '')
	const pref = parseAcceptPreferredFormat(accept)
	if (pref) return pref
	if (prefersMarkdownViaUserAgent(event)) return 'markdown'
	return null
}

/** `/year/month/day/slug` with optional `.md` / `.json` on the last segment */
function parsePostPath(pathname: string): { postPath: string; explicitFormat: 'markdown' | 'json' | null } | null {
	const clean = pathname.replace(/\/+$/, '').replace(/^\/+/, '')
	const parts = clean.split('/').filter(Boolean)
	if (parts.length !== 4) return null

	const [y, mo, d, slugPart] = parts
	if (!y || !mo || !d || !slugPart) return null

	let explicitFormat: 'markdown' | 'json' | null = null
	let slug = slugPart

	const lower = slugPart.toLowerCase()
	if (lower.endsWith('.json')) {
		explicitFormat = 'json'
		slug = slugPart.slice(0, -'.json'.length)
	} else if (lower.endsWith('.md')) {
		explicitFormat = 'markdown'
		slug = slugPart.slice(0, -'.md'.length)
	}

	if (!slug) return null

	return { postPath: `${y}/${mo}/${d}/${slug}`, explicitFormat }
}

function negotiatePostFormat(
	event: H3Event,
	explicitFormat: 'markdown' | 'json' | null,
): 'markdown' | 'json' | null {
	if (explicitFormat) return explicitFormat

	const accept = String(getRequestHeader(event, 'accept') ?? '')
	const pref = parseAcceptPreferredFormat(accept)
	if (pref) return pref

	if (prefersMarkdownViaUserAgent(event)) return 'markdown'
	return null
}

export default defineEventHandler(async (event) => {
	if (event.req.method !== 'GET') return

	const path = event.url.pathname

	if (path === '/') {
		const fmt = negotiateRootFormat(event)
		if (fmt === 'markdown') {
			setResponseHeader(event, 'content-type', 'text/markdown; charset=utf-8')
			return `# Article.sh

## Publish

\`POST /\` with JSON body \`{ "title", "author", "content" }\`.

## Read a post

- HTML: \`GET /{year}/{month}/{day}/{slug}\`
- Markdown: \`Accept: text/markdown\`, URL suffix \`.md\`, or clients like \`curl\`
- JSON: \`Accept: application/json\`, URL suffix \`.json\`, or \`application/json\` before other types in \`Accept\`
`
		}
		if (fmt === 'json') {
			setResponseHeader(event, 'content-type', 'application/json; charset=utf-8')
			return {
				name: 'Article.sh',
				description: 'A distraction-free markdown editor for publishing beautiful articles.',
				endpoints: {
					publish: { method: 'POST', path: '/', body: { title: 'string', author: 'string', content: 'string' } },
					readPost: {
						html: 'GET /{year}/{month}/{day}/{slug}',
						markdown: 'GET same path with Accept: text/markdown, or append .md to the slug segment',
						json: 'GET same path with Accept: application/json, or append .json to the slug segment',
					},
				},
			}
		}
		return
	}

	const parsed = parsePostPath(path)
	if (!parsed) return

	const { postPath, explicitFormat } = parsed
	const fmt = negotiatePostFormat(event, explicitFormat)

	if (!fmt) return

	if (fmt === 'markdown') {
		const markdown = await readPostMarkdown(postPath)
		if (!markdown) {
			throw createError({ statusCode: 404, statusMessage: 'Post not found' })
		}
		setResponseHeader(event, 'content-type', 'text/markdown; charset=utf-8')
		return markdown
	}

	const dto = await loadPostDto(postPath)
	if (!dto) {
		throw createError({ statusCode: 404, statusMessage: 'Post not found' })
	}
	setResponseHeader(event, 'content-type', 'application/json; charset=utf-8')
	return dto
})
