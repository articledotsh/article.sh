import { createError, defineEventHandler, getRouterParam } from 'h3'
import { loadPostDto } from '../../../../../utils/post-dto'

export default defineEventHandler(async (event) => {
	const year = getRouterParam(event, 'year')
	const month = getRouterParam(event, 'month')
	const day = getRouterParam(event, 'day')
	const slug = getRouterParam(event, 'slug')

	if (!year || !month || !day || !slug) {
		throw createError({ statusCode: 400, statusMessage: 'Missing post path params' })
	}

	const postPath = `${year}/${month}/${day}/${slug}`
	const dto = await loadPostDto(postPath)
	if (!dto) {
		throw createError({ statusCode: 404, statusMessage: 'Post not found' })
	}

	return dto
})
