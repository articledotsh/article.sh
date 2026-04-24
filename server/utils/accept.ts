export function wantsMarkdown(event: { node: { req: { headers: Record<string, string | string[] | undefined> } } }) {
	const accept = String(event.node.req.headers.accept || '').toLowerCase()
	return accept.includes('text/markdown')
}
