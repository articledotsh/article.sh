import { defineEventHandler, readBody } from 'h3'
import { createPostFromInput } from '../utils/post-create'

type PostInput = { title?: string; author?: string; body?: string }

export default defineEventHandler(async (event) => {
	const payload = await readBody<PostInput>(event)
	return createPostFromInput({ title: payload?.title, author: payload?.author, body: payload?.body })
})
