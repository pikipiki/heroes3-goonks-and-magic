import type { RecruitRow } from './recruitment-batch-rows.types.mjs'

export interface BatchAnswer {
  readonly expected: () => readonly RecruitRow[] | null
  readonly start: (asked: readonly RecruitRow[]) => void
  readonly follow: (frame: unknown) => void
  readonly rest: () => void
  readonly forget: () => void
}
