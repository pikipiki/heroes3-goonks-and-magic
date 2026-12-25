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
    const note = translate('recruitAll.result')
    const label = translate('common.back')

    return {
      rows: shownRows,
      note,
      isResult: true,
      primary: { label, busy: false },
      cancelLabel: null,
    }
  }

  const isWaiting = step === 'waiting'

  const note = translate('recruitAll.question')
  const label = translate(
    isWaiting ? 'recruitment.waiting' : 'recruitment.recruitAll',
  )
  const cancelLabel = translate('common.cancel')

  return {
    rows: shownRows,
    note,
    isResult: false,
    primary: {
      label,
      busy: isWaiting,
    },
    cancelLabel,
  }
}
