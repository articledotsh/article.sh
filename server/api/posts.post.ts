import { createError, defineEventHandler, readBody } from 'h3'
import { writePostMarkdown } from '../utils/github'
import { makePostSlug } from '../utils/slug'

type PostInput = {
	title?: string
	author?: string
	body?: string
}

function escapeQuotes(v: string) {
	return v.replace(/"/g, '\\"')
}

function buildMarkdown(input: { title: string; author: string; body: string }) {
	return `---
title: "${escapeQuotes(input.title)}"
author: "${escapeQuotes(input.author)}"
createdAt: "${new Date().toISOString()}"
---

${input.body}
`
}

export default defineEventHandler(async (event) => {
	const payload = await readBody<PostInput>(event)

	const title = String(payload?.title || '').trim() || 'Untitled'
	const author = String(payload?.author || '').trim() || 'Anonymous'
	const body = String(payload?.body || '')

	if (!title.trim() && !body.trim()) {
		throw createError({ statusCode: 400, statusMessage: 'title or body required' })
	}

	for (let i = 0; i < 5; i++) {
		const slug = makePostSlug(title)
		try {
			await writePostMarkdown({ slug, markdown: buildMarkdown({ title, author, body }) })
			return { slug, url: `/${slug}` }
		} catch (error: unknown) {
			if (typeof error === 'object' && error && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 409) {
				continue
			}
			throw error
		}
	}

	throw createError({ statusCode: 500, statusMessage: 'Could not allocate unique slug' })
})
