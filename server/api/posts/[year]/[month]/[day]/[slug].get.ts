import { createError, defineEventHandler, getRequestHeader, getRouterParam } from 'h3'
import { parseFrontmatter } from '../../../../../utils/post-dto'
import { readPostMarkdown } from '../../../../../utils/github'

export default defineEventHandler(async (event) => {
	const year = getRouterParam(event, 'year')
	const month = getRouterParam(event, 'month')
	const day = getRouterParam(event, 'day')
	const slug = getRouterParam(event, 'slug')

	if (!year || !month || !day || !slug) {
		throw createError({ statusCode: 400, statusMessage: 'Missing post path params' })
	}

	const postPath = `${year}/${month}/${day}/${slug}`
	const markdown = await readPostMarkdown(postPath)
	if (!markdown) {
		throw createError({ statusCode: 404, statusMessage: 'Post not found' })
	}

	const accept = String(getRequestHeader(event, 'accept') ?? '').toLowerCase()
	if (accept.includes('application/json')) {
		const id = slug
		const { frontmatter, body } = parseFrontmatter(markdown)
		return {
			id,
			path: postPath,
			title: frontmatter.title || slug,
			author: frontmatter.author || 'Anonymous',
			createdAt: frontmatter.createdAt || '',
			body,
		}
	}

	return markdown
})
