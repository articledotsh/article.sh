/** Approximate word count for Markdown source, used for editor stats and reading time. */
export function markdownWordCount(markdown: string): number {
	const text = markdown
		.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, ' ')
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/`[^`\n]*`/g, ' ')
		.replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, ' ')
		.replace(/[*_~|]/g, ' ')

	return text.trim() ? text.trim().split(/\s+/).length : 0
}

export function markdownReadingMinutes(markdown: string, wordsPerMinute = 220): number {
	const words = markdownWordCount(markdown)
	return words > 0 ? Math.max(1, Math.ceil(words / wordsPerMinute)) : 0
}
