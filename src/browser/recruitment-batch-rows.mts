import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'

export interface RecruitedUnit {
  readonly id: number
  readonly key: string
  readonly name: string
  readonly icon: string
}

export interface RecruitRow {
  readonly level: number
  readonly count: number
  readonly unit: RecruitedUnit
  readonly recruited?: number
}

function stockOf(
  { fortFamilies = [] }: RecruitmentHallState,
  level: number,
): number | undefined {
  return fortFamilies.find((family) => family.level === level)?.count
}

export function recruitRows({
  fortFamilies = [],
}: RecruitmentHallState): readonly RecruitRow[] {
  return fortFamilies.flatMap(({ level, count, variants }) => {
    const best = variants.filter((unit) => unit.built).at(-1)

    if (!best) {
      return []
    }

    const { id: unitId, key: creatureKey, name, icon } = best

    return [
      { level, count, unit: { id: unitId, key: creatureKey, name, icon } },
    ]
  })
}

export function recruitedRows(
  rows: readonly RecruitRow[],
  hall: RecruitmentHallState,
): readonly RecruitRow[] {
  return rows.map((asked) => {
    const count = stockOf(hall, asked.level) ?? asked.count

    return { ...asked, count, recruited: Math.max(0, asked.count - count) }
  })
}

export function hasStockChanged(
  rows: readonly RecruitRow[],
  hall: RecruitmentHallState,
): boolean {
  return rows.some(({ level, count }) => stockOf(hall, level) !== count)
}

export function stockSignature({
  fortFamilies = [],
}: RecruitmentHallState): string {
  return JSON.stringify(fortFamilies.map(({ level, count }) => [level, count]))
}
