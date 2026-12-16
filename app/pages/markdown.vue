<script setup lang="ts">
import { Markdown } from '@comark/vue'
import {
	ProseA,
	ProseBlockquote,
	ProseCode,
	ProseEm,
	ProseH1,
	ProseH2,
	ProseH3,
	ProseH4,
	ProseHr,
	ProseImg,
	ProseLi,
	ProseOl,
	ProseP,
	ProsePre,
	ProseStrong,
	ProseTable,
	ProseTbody,
	ProseTd,
	ProseTh,
	ProseThead,
	ProseTr,
	ProseUl,
} from '#components'

/** @nuxt/ui Prose has H1–H4 only — map h5/h6 to ProseH4 */
const proseComponents = {
	a: ProseA,
	blockquote: ProseBlockquote,
	code: ProseCode,
	em: ProseEm,
	h1: ProseH1,
	h2: ProseH2,
	h3: ProseH3,
	h4: ProseH4,
	h5: ProseH4,
	h6: ProseH4,
	hr: ProseHr,
	img: ProseImg,
	li: ProseLi,
	ol: ProseOl,
	p: ProseP,
	pre: ProsePre,
	strong: ProseStrong,
	table: ProseTable,
	tbody: ProseTbody,
	td: ProseTd,
	th: ProseTh,
	thead: ProseThead,
	tr: ProseTr,
	ul: ProseUl,
} as Record<string, unknown>

const site = useSiteConfig()
const origin = computed(() => String(site.url || 'https://article.sh').replace(/\/+$/, ''))

useArticleSeo({
	title: 'Markdown + Comark syntax playground',
	description: 'Internal playground for Article.sh markdown rendering.',
	url: computed(() => `${origin.value}/markdown`),
	robots: 'noindex,nofollow',
})
const markdown = `
---
title: "Markdown + Comark syntax playground"
date: 2026-05-08
tags:
  - markdown
  - comark
---

# H1 Heading
## H2 Heading
### H3 Heading
#### H4 Heading
##### H5 Heading
###### H6 Heading

---

## Paragraphs
Regular paragraph text with a second sentence.

Two spaces at the end of a line  
to force a line break (GFM-style).

## Emphasis
*Italic* and _italic_.

**Bold** and __bold__.

***Bold + italic*** (triple emphasis).

~~Strikethrough~~

Inline code: \`const x = 1\`

## Blockquote
> A blockquote can span multiple lines.
>
> - Nested list item
> - Another one

## Links
[Inline link](https://example.com)

[Reference link][ref-id]

Autolink: <https://example.com>

[ref-id]: https://example.com "Optional title"

## Images
![Alt text](https://placehold.co/600x200/png?text=Image)

## Lists
### Unordered list
- Item 1
- Item 2
  - Nested item
  - Nested item 2

### Ordered list
1. First
2. Second
   1. Sub-item
   2. Sub-item

### Task list (GFM)
- [ ] Not done
- [x] Done

## Code
Inline code already shown above.

### Fenced code block
\`\`\`ts
type User = {
  id: string
  name: string
}

export function greet(user: User) {
  return 'Hello, ' + user.name + '!'
}
\`\`\`

### Indented code block
    // This is an indented code block
    const indented = true

## Horizontal rule
Use three dashes or stars:

***

## Tables (GFM)
| Left aligned | Center aligned | Right aligned |
|:------------|:--------------:|--------------:|
| 1           | 2               | 3             |
| apples      | bananas         | cherries      |

## Footnotes (if supported by renderer)
Footnote reference[^1] and another[^long].

[^1]: A short footnote.
[^long]: A longer footnote that can span lines.

## HTML (if allowed)
<details>
  <summary>HTML details</summary>
  <p>This is HTML inside Markdown.</p>
</details>

---
## Comark-specific examples
### Inline component example
Hello **World** with :my-component{.text-red name="foo"}!

`
</script>

<template>
	<div class="prose prose-sm mx-auto max-w-3xl p-6">
		<Markdown :value="markdown" :components="proseComponents" />
	</div>
</template>
