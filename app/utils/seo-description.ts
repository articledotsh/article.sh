function plainTextFromNodes(nodes: unknown[]): string {
	if (!Array.isArray(nodes)) return ''

	const parts: string[] = []
	for (const node of nodes) {
		if (typeof node === 'string') {
			parts.push(node)
		} else if (Array.isArray(node)) {
			const text = plainTextFromNodes(node.slice(1))
			if (text) parts.push(text)
		}
	}

	return parts.join(' ').replace(/\s+/g, ' ').trim()
}

type ArticleTree = {
	frontmatter?: { description?: string }
	meta?: { description?: string }
	nodes?: unknown[]
} | null | undefined

export function resolveArticleDescription(
	explicit: string,
	tree: ArticleTree,
	fallbackTitle: string,
): string {
	const fromExplicit = explicit.trim()
	if (fromExplicit) return fromExplicit

	const fromMeta = tree?.meta?.description?.trim()
	if (fromMeta) return fromMeta

	const fromFrontmatter = tree?.frontmatter?.description?.trim()
	if (fromFrontmatter) return fromFrontmatter

	for (const node of tree?.nodes ?? []) {
		if (!Array.isArray(node)) continue
		const tag = node[0]
		if (tag === 'h1') continue
		if (tag === 'p' || tag === 'blockquote') {
			const text = plainTextFromNodes(node.slice(1)).slice(0, 160)
			if (text) return text
		}
	}

	const fromTitle = fallbackTitle.trim()
	return fromTitle || 'Article.sh'
}
