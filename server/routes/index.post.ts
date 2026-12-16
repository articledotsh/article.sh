import {
	createError,
	defineEventHandler,
	getRequestHeader,
	getRequestIP,
	readBody,
	setResponseHeader,
	type H3Event,
} from 'h3'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import { createPostFromInput, type CreatePostInput } from '../utils/post-create'

const RATE_LIMIT_MAX = Number(process.env.POST_RATE_LIMIT_MAX || 10)
const RATE_LIMIT_WINDOW_MS = Number(process.env.POST_RATE_LIMIT_WINDOW_MS || 60_000)
const RATE_LIMIT_WINDOW_SECONDS = Math.max(1, Math.ceil(RATE_LIMIT_WINDOW_MS / 1000))

const postCreateLimiter = new RateLimiterMemory({
	keyPrefix: 'post-create',
	points: RATE_LIMIT_MAX,
	duration: RATE_LIMIT_WINDOW_SECONDS,
})

function clientIp(event: H3Event) {
	const forwarded = getRequestHeader(event, 'x-forwarded-for')
	if (typeof forwarded === 'string' && forwarded.trim()) {
		return forwarded.split(',')[0]?.trim() || 'unknown'
	}
	return getRequestIP(event) || 'unknown'
}

async function enforceRateLimit(event: H3Event) {
	const key = clientIp(event)
	try {
		const state = await postCreateLimiter.consume(key, 1)
		setResponseHeader(event, 'x-ratelimit-limit', String(RATE_LIMIT_MAX))
		setResponseHeader(event, 'x-ratelimit-remaining', String(Math.max(0, state.remainingPoints)))
	} catch (rejected) {
		const info = rejected as { msBeforeNext?: number; remainingPoints?: number } | undefined
		const retryAfterSeconds = Math.max(1, Math.ceil((info?.msBeforeNext || 1000) / 1000))
		setResponseHeader(event, 'x-ratelimit-limit', String(RATE_LIMIT_MAX))
		setResponseHeader(event, 'x-ratelimit-remaining', String(Math.max(0, info?.remainingPoints || 0)))
		setResponseHeader(event, 'retry-after', String(retryAfterSeconds))
		throw createError({ statusCode: 429, statusMessage: 'Rate limit exceeded' })
	}
}

export default defineEventHandler(async (event) => {
	await enforceRateLimit(event)
	const payload = await readBody<CreatePostInput>(event)
	return createPostFromInput({
		title: payload?.title,
		author: payload?.author,
		content: payload?.content,
	})
})
