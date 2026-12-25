import { readRecruitmentHall } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { recruitmentOrders } from './engine/town-orders.mjs'
import { createBatchAnswer } from './recruitment-batch-answer.mjs'
import { recruitedRows, recruitRows } from './recruitment-batch-rows.mjs'
import { required } from './required-value.mjs'
import { showRecruitmentBatch } from './ui/mui-runtime.mjs'
import { uiText } from './ui/primitives.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type {
  RecruitedUnit,
  RecruitRow,
} from './recruitment-batch-rows.types.mjs'

export type BatchStep = 'question' | 'result' | 'waiting'

export interface BatchScreenState {
  readonly step: BatchStep
  readonly rows: readonly RecruitRow[]
}

export interface RecruitmentBatchServices {
  readonly state: StateSource<BatchScreenState>
  readonly sheet: Element
  readonly pictureOf: (unit: RecruitedUnit) => string
  readonly confirm: () => void
  readonly close: () => void
}

export interface BatchFrame {
  readonly mode?: string
  readonly turn?: boolean
}

export interface RecruitmentBatchOptions {
  readonly root: HTMLElement
  readonly body: HTMLElement
  readonly getState: () => BatchFrame
  readonly openSheet: (name: string, title: string) => void
  readonly closeSheet: () => void
  readonly command: SendOrder
  readonly pictureOf: (unit: RecruitedUnit) => string
}

export interface RecruitmentBatch {
  readonly update: (frame: BatchFrame) => void
}

const HALL_MODE = 'fort'
const RECRUIT_ALL_EVENT = 'goonk-recruit-all'
const QUESTION_SHEET = 'recruit-all'
const RESULT_SHEET = 'recruitment-summary'
const LEAVING_MODES: ReadonlySet<unknown> = new Set(['menu', 'lobby', 'load'])

export function createRecruitmentBatch({
  root,
  body,
  getState,
  openSheet,
  closeSheet,
  command,
  pictureOf,
}: RecruitmentBatchOptions): RecruitmentBatch {
  const state = createStateStore<BatchScreenState>({
    step: 'question',
    rows: [],
  })
  const services: RecruitmentBatchServices = {
    state,
    sheet: required(body.closest('.mobile-sheet'), 'recruitment sheet'),
    pictureOf,
    confirm,
    close: closeSheet,
  }
  const answer = createBatchAnswer(finish)

  function readyHall(): RecruitmentHallState | null {
    const frame = getState()

    return frame.turn && !answer.expected() ? readRecruitmentHall(frame) : null
  }

  function show(name: string, title: string, screen: BatchScreenState): void {
    openSheet(name, title)
    state.publish(screen)
    showRecruitmentBatch(body, services)
  }

  function finish(): void {
    const frame = getState()
    const hall = frame.mode === HALL_MODE ? readRecruitmentHall(frame) : null
    const rows = answer.expected()

    answer.rest()

    if (!rows || !hall) {
      return
    }

    answer.forget()

    if (root.dataset['sheet'] === QUESTION_SHEET) {
      show(RESULT_SHEET, uiText('Recruited creatures', 'Créatures recrutées'), {
        step: 'result',
        rows: recruitedRows(rows, hall),
      })
    }
  }

  function askPlayer(): void {
    const hall = readyHall()

    if (hall) {
      show(
        QUESTION_SHEET,
        uiText('Recruit all creatures', 'Recruter toutes les créatures'),
        { step: 'question', rows: recruitRows(hall) },
      )
    }
  }

  function confirm(): void {
    const hall = readyHall()

    if (hall) {
      answer.start(recruitRows(hall))
      state.publish({ ...state.read(), step: 'waiting' })
      recruitmentOrders.recruitAll(command)
    }
  }

  function update(frame: BatchFrame): void {
    if (LEAVING_MODES.has(frame.mode)) {
      answer.forget()
    } else if (frame.mode === HALL_MODE) {
      answer.follow(frame)
    }
  }

  root.addEventListener(RECRUIT_ALL_EVENT, askPlayer)

  return { update }
}
