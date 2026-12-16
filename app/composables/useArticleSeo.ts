import { toValue, type MaybeRefOrGetter } from 'vue'

type OgImageComponentName = Parameters<typeof defineOgImage>[0]

export type ArticleSeoOptions = {
	title: MaybeRefOrGetter<string>
	description: MaybeRefOrGetter<string>
	url: MaybeRefOrGetter<string>
	ogTitle?: MaybeRefOrGetter<string>
	ogDescription?: MaybeRefOrGetter<string>
	ogImage?: MaybeRefOrGetter<string | undefined>
	twitterCard?: 'summary' | 'summary_large_image'
	robots?: MaybeRefOrGetter<string>
	ogType?: 'website' | 'article'
	author?: MaybeRefOrGetter<string | undefined>
	articlePublishedTime?: MaybeRefOrGetter<string | undefined>
	ogImageComponent?: OgImageComponentName
	ogImageProps?: MaybeRefOrGetter<Record<string, unknown>>
}

function resolve<T>(value: MaybeRefOrGetter<T>) {
	return () => toValue(value)
}

function resolveProps(props: MaybeRefOrGetter<Record<string, unknown>>) {
	const resolved: Record<string, unknown> = {}
	for (const [key, value] of Object.entries(toValue(props))) {
		resolved[key] = toValue(value)
	}
	return resolved
}

export function useArticleSeo(options: ArticleSeoOptions) {
	let ogImagePath: string | undefined
	if (options.ogImageComponent && options.ogImageProps) {
		ogImagePath = defineOgImage(
			options.ogImageComponent,
			resolveProps(options.ogImageProps) as never,
		)[0]
	}

	const ogImageUrl = ogImagePath
		? withSiteUrl(ogImagePath, { withBase: true, canonical: !import.meta.dev })
		: undefined

	const resolveOgImage = () => {
		if (options.ogImage) return toValue(options.ogImage)
		return ogImageUrl?.value
	}

	useSeoMeta({
		title: resolve(options.title),
		description: resolve(options.description),
		ogTitle: resolve(options.ogTitle ?? options.title),
		ogDescription: resolve(options.ogDescription ?? options.description),
		ogUrl: resolve(options.url),
		ogImage: resolveOgImage,
		ogSiteName: 'Article.sh',
		ogType: options.ogType ?? 'website',
		ogLocale: 'en_US',
		twitterTitle: resolve(options.ogTitle ?? options.title),
		twitterDescription: resolve(options.ogDescription ?? options.description),
		twitterImage: resolveOgImage,
		twitterCard: options.twitterCard ?? 'summary_large_image',
		robots: options.robots ? resolve(options.robots) : 'index,follow',
		author: options.author ? resolve(options.author) : undefined,
		articlePublishedTime: options.articlePublishedTime
			? resolve(options.articlePublishedTime)
			: undefined,
	})

	useHead({
		link: [{ rel: 'canonical', href: resolve(options.url) }],
	})
}
