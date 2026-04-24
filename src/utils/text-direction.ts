/**
 * Heuristic RTL scripts: Arabic, Hebrew, Syriac, and related blocks used by Farsi/Arabic/Hebrew.
 * First strong character of the (trimmed) title drives auto direction.
 */
export function isRtlScriptCodePoint(codePoint: number): boolean {
	return (
		// Hebrew
		(codePoint >= 0x0590 && codePoint <= 0x05ff) ||
		// Arabic, Persian
		(codePoint >= 0x0600 && codePoint <= 0x06ff) ||
		// Syriac, Arabic supplement, Arabic Extended-A, etc.
		(codePoint >= 0x0700 && codePoint <= 0x08ff) ||
		// Arabic Presentation Forms
		(codePoint >= 0xfb50 && codePoint <= 0xfdff) ||
		(codePoint >= 0xfe70 && codePoint <= 0xfeff)
	)
}

function firstMeaningfulGrapheme(s: string): string {
	const t = s.trim()
	if (!t) return ''
	try {
		const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
		for (const { segment } of seg.segment(t)) {
			if (segment.trim()) return segment
		}
	} catch {
		/* Safari & older env without Segmenter for grapheme */
	}
	for (const ch of t) {
		if (ch.trim()) return ch
	}
	return ''
}

export function detectDirFromTitle(title: string): 'ltr' | 'rtl' {
	const g = firstMeaningfulGrapheme(title)
	if (!g) return 'ltr'
	const cp = g.codePointAt(0)
	if (cp === undefined) return 'ltr'
	return isRtlScriptCodePoint(cp) ? 'rtl' : 'ltr'
}
