import { readRecruitmentHall } from './engine/state-check.mjs'
import { hasStockChanged, stockSignature } from './recruitment-batch-rows.mjs'
import { createTimer } from './timed-wait.mjs'
import type { RecruitRow } from './recruitment-batch-rows.mjs'

export interface BatchAnswer {
  readonly expected: () => readonly RecruitRow[] | null
  readonly start: (asked: readonly RecruitRow[]) => void
  readonly follow: (frame: unknown) => void
  readonly rest: () => void
  readonly forget: () => void
}

const ANSWER_LIMIT = 2200
const SETTLE_DELAY = 350

export function createBatchAnswer(finish: () => void): BatchAnswer {
  const answer = createTimer(ANSWER_LIMIT, finish)
  const settle = createTimer(SETTLE_DELAY, finish)
  let rows: readonly RecruitRow[] | null = null
  let signature = ''

  function forget(): void {
    rows = null
    answer.stop()
    settle.stop()
  }

  function expected(): readonly RecruitRow[] | null {
    return rows
  }

  function start(asked: readonly RecruitRow[]): void {
    rows = asked
    signature = ''
    answer.start()
  }

  function follow(frame: unknown): void {
    if (!rows) {
      return
    }

    if (!answer.running) {
      answer.start()
    }

    const hall = readRecruitmentHall(frame)
    const next = hall ? stockSignature(hall) : signature

    if (!hall || next === signature) {
      return
    }

    signature = next
    settle.stop()

    if (hasStockChanged(rows, hall)) {
      settle.start()
    }
  }

  return {
    expected,
    start,
    follow,
    rest: answer.stop,
    forget,
  }
}
