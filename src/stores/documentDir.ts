import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { detectDirFromTitle } from '../utils/text-direction'

export const useDocumentDirStore = defineStore('documentDir', () => {
	/** Watches the current “title” line used only for bidi (editor title or post title on read). */
	const titleForDir = ref('')

	/** `null` = follow auto detection from `titleForDir` */
	const manualOverride = ref<null | 'ltr' | 'rtl'>(null)

	const autoDir = computed(() => detectDirFromTitle(titleForDir.value))

	const effectiveDir = computed<'ltr' | 'rtl'>(() => manualOverride.value ?? autoDir.value)

	function setTitleForDir(text: string) {
		titleForDir.value = text
		if (!text.trim()) {
			manualOverride.value = null
		}
	}

	function toggleDirection() {
		manualOverride.value = effectiveDir.value === 'rtl' ? 'ltr' : 'rtl'
	}

	return {
		titleForDir,
		manualOverride,
		autoDir,
		effectiveDir,
		setTitleForDir,
		toggleDirection,
	}
})
