import { customAlphabet } from 'nanoid'
import slugify from 'slugify'

const idAlphabet = '23456789abcdefghjkmnpqrstuvwxyz'
const random6 = customAlphabet(idAlphabet, 6)

export function makePostSlug(title: string) {
	const base =
		slugify(title || 'untitled', {
			lower: true,
			strict: true,
			trim: true,
		}) || 'untitled'

	return `${base}_${random6()}`
}
