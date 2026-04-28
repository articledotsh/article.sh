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

	const postPath = path.replace(/^\/+/, '')
	const parts = postPath.split('/')
	if (parts.length !== 4 || parts.some((p) => !p)) return

	const markdown = await readPostMarkdown(postPath)
	if (!markdown) return
	setHeader(event, 'content-type', 'text/markdown; charset=utf-8')
	return markdown
})
