import type { RecruitedUnit } from '../browser/recruitment-batch-rows.mjs'

export interface BatchRowView {
  readonly level: number
  readonly unit: RecruitedUnit
  readonly facts: string
}

export interface BatchActionView {
  readonly label: string
  readonly busy: boolean
}

export interface RecruitmentBatchView {
  readonly rows: readonly BatchRowView[]
  readonly note: string
  readonly isResult: boolean
  readonly primary: BatchActionView
  readonly cancelLabel: string | null
}
