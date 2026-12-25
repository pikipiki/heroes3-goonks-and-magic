import { fillMessage } from './gameText'
import { stockText } from './recruitmentHallView'
import type { BatchScreenState } from '../browser/recruitment-batch.mjs'
import type { RecruitRow } from '../browser/recruitment-batch-rows.mjs'
import type { Wording } from './gameText.types'
import type { RecruitmentBatchView } from './recruitmentBatchView.types'

type Translate = Wording['translate']

const SEPARATOR = ' · '

function factsOf(
  { count, recruited }: RecruitRow,
  translate: Translate,
): string {
  const stock = stockText(count, translate)

  if (recruited === undefined) {
    return stock
  }

  const message =
    recruited === 1 ? 'recruitAll.recruitedOne' : 'recruitAll.recruited'

  return [fillMessage(translate(message), recruited), stock].join(SEPARATOR)
}

export function recruitmentBatchView(
  { step, rows }: BatchScreenState,
  translate: Translate,
): RecruitmentBatchView {
  const shownRows = rows.map((creatureRow) => ({
    level: creatureRow.level,
    unit: creatureRow.unit,
    facts: factsOf(creatureRow, translate),
  }))

  if (step === 'result') {
    return {
      rows: shownRows,
      note: translate('recruitAll.result'),
      isResult: true,
      primary: { label: translate('common.back'), busy: false },
      cancelLabel: null,
    }
  }

  const isWaiting = step === 'waiting'

  return {
    rows: shownRows,
    note: translate('recruitAll.question'),
    isResult: false,
    primary: {
      label: translate(
        isWaiting ? 'recruitment.waiting' : 'recruitment.recruitAll',
      ),
      busy: isWaiting,
    },
    cancelLabel: translate('common.cancel'),
  }
}
