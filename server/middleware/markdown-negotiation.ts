import { defineEventHandler, setHeader } from 'h3'
import { wantsMarkdown } from '../utils/accept'
import { readPostMarkdown } from '../utils/github'

export default defineEventHandler(async (event) => {
	if (event.node.req.method !== 'GET') return
	if (!wantsMarkdown(event)) return

	const path = event.path
	if (path === '/') {
		setHeader(event, 'content-type', 'text/markdown; charset=utf-8')
		return `# TODO

- Add publishing instructions.
- Add markdown syntax guide.
- Add API examples.
`
	}

	const slug = path.replace(/^\/+/, '')
	if (!slug || slug.includes('/')) return

	const markdown = await readPostMarkdown(slug)
	if (!markdown) return
	setHeader(event, 'content-type', 'text/markdown; charset=utf-8')
	return markdown
})
