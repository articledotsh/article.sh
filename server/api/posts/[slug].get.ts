import { createError, defineEventHandler, getRouterParam } from 'h3'
import { readPostMarkdown } from '../../utils/github'

function parseFrontmatter(markdown: string) {
	const m = markdown.match(/^---\n([\s\S]*?)\n---\n?/)
	if (!m) return { frontmatter: {} as Record<string, string>, body: markdown }

	const frontmatter: Record<string, string> = {}
	for (const line of m[1].split('\n')) {
		const idx = line.indexOf(':')
		if (idx === -1) continue
		const key = line.slice(0, idx).trim()
		const value = line.slice(idx + 1).trim().replace(/^"(.*)"$/, '$1')
		frontmatter[key] = value
	}
	return { frontmatter, body: markdown.slice(m[0].length) }
}

export default defineEventHandler(async (event) => {
	const slug = getRouterParam(event, 'slug')
	if (!slug) {
		throw createError({ statusCode: 400, statusMessage: 'Missing slug' })
	}

	const markdown = await readPostMarkdown(slug)
	if (!markdown) {
		throw createError({ statusCode: 404, statusMessage: 'Post not found' })
	}

	const { frontmatter, body } = parseFrontmatter(markdown)
	return {
		id: slug,
		title: frontmatter.title || slug,
		author: frontmatter.author || 'Anonymous',
		createdAt: frontmatter.createdAt || '',
		body,
	}
})
