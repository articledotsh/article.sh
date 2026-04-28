import { createError, defineEventHandler, readBody } from 'h3'
import { writePostMarkdown } from '../utils/github'
import { makePostPath } from '../utils/slug'

type PostInput = {
	title?: string
	author?: string
	body?: string
}

function escapeQuotes(v: string) {
	return v.replace(/"/g, '\\"')
}

function buildMarkdown(input: { title: string; author: string; body: string; createdAt: string }) {
	return `---
title: "${escapeQuotes(input.title)}"
author: "${escapeQuotes(input.author)}"
createdAt: "${input.createdAt}"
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

	const now = new Date()
	const createdAt = now.toISOString()

	for (let i = 0; i < 5; i++) {
		const postPath = makePostPath(title, now)
		const slug = postPath.split('/').pop() || postPath
		try {
			await writePostMarkdown({ postPath, markdown: buildMarkdown({ title, author, body, createdAt }) })
			return { slug, postPath, url: `/${postPath}` }
		} catch (error: unknown) {
			if (typeof error === 'object' && error && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 409) {
				continue
			}
			throw error
		}
	}

	throw createError({ statusCode: 500, statusMessage: 'Could not allocate unique slug' })
})
