import { readPostMarkdown } from './github'

export type PostDTO = {
	id: string
	path: string
	title: string
	author: string
	createdAt: string
	body: string
}

export function parseFrontmatter(markdown: string) {
	const m = markdown.match(/^---\n([\s\S]*?)\n---\n?/)
	if (!m) return { frontmatter: {} as Record<string, string>, body: markdown }

	const frontmatter: Record<string, string> = {}
	for (const line of (m[1] ?? '').split('\n')) {
		const idx = line.indexOf(':')
		if (idx === -1) continue
		const key = line.slice(0, idx).trim()
		const value = line.slice(idx + 1).trim().replace(/^"(.*)"$/, '$1')
		frontmatter[key] = value
	}
	return { frontmatter, body: markdown.slice(m[0].length) }
}

export async function loadPostDto(postPath: string): Promise<PostDTO | null> {
	const markdown = await readPostMarkdown(postPath)
	if (!markdown) return null

	const slug = postPath.split('/').pop() || ''
	const { frontmatter, body } = parseFrontmatter(markdown)
	return {
		id: slug,
		path: postPath,
		title: frontmatter.title || slug,
		author: frontmatter.author || 'Anonymous',
		createdAt: frontmatter.createdAt || '',
		body,
	}
}
