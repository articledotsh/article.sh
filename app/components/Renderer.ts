import { defineComarkComponent } from '@comark/vue'
import { Math } from '@comark/vue/plugins/math'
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

export default defineComarkComponent({
  components: {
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
    Math
  }
})
