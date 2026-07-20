import { toValue, type MaybeRefOrGetter } from 'vue'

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
	ogImageComponent?: string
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
	const route = useRoute()
	const nuxtApp = useNuxtApp()

	if (options.ogImageComponent && options.ogImageProps) {
		defineOgImage(options.ogImageComponent, options.ogImageProps)
	}

	const resolveOgImage = () => {
		if (options.ogImage) return toValue(options.ogImage)
		if (!options.ogImageComponent || !options.ogImageProps) return undefined

		return nuxtApp.runWithContext(() => {
			const { path } = getOgImagePath(route.path, {
				component: options.ogImageComponent,
				props: resolveProps(options.ogImageProps),
			})

			return withSiteUrl(path, { withBase: true, canonical: !import.meta.dev })
		})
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
