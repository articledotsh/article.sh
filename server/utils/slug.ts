import { customAlphabet } from 'nanoid'
import slugify from 'slugify'

const idAlphabet = '0123456789abcdefghjkmnpqrstuvwxyz'
const random4 = customAlphabet(idAlphabet, 4)

export function makePostSlug(title: string) {
	const base =
		slugify(title || 'untitled', {
			lower: true,
			strict: true,
			trim: true,
		}) || 'untitled'

	return `${base}_${random4()}`
}

function pad2(v: number) {
	return String(v).padStart(2, '0')
}

export function makePostPath(title: string, now = new Date()) {
	const slug = makePostSlug(title)
	const year = String(now.getUTCFullYear())
	const month = pad2(now.getUTCMonth() + 1)
	const day = pad2(now.getUTCDate())
	return `${year}/${month}/${day}/${slug}`
}
