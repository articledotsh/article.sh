function isRtlScriptCodePoint(codePoint: number) {
	return (
		(codePoint >= 0x0590 && codePoint <= 0x05ff) || // Hebrew
		(codePoint >= 0x0600 && codePoint <= 0x06ff) || // Arabic/Persian
		(codePoint >= 0x0700 && codePoint <= 0x08ff) || // Syriac + Arabic ext
		(codePoint >= 0xfb50 && codePoint <= 0xfdff) || // Arabic presentation forms A
		(codePoint >= 0xfe70 && codePoint <= 0xfeff) // Arabic presentation forms B
	)
}

function firstMeaningfulChar(input: string) {
	const t = input.trim()
	if (!t) return ''
	for (const ch of t) {
		if (ch.trim()) return ch
	}
	return ''
}

export function detectTitleDirection(title: string): 'ltr' | 'rtl' {
	const first = firstMeaningfulChar(title)
	if (!first) return 'ltr'
	const cp = first.codePointAt(0)
	if (cp === undefined) return 'ltr'
	return isRtlScriptCodePoint(cp) ? 'rtl' : 'ltr'
}
