import type { PreviewUnit } from './creature-preview-source.mjs'

export interface FortUnit {
  readonly id: number
  readonly level: number
  readonly count?: number
  readonly name?: string
  readonly rank?: number
  readonly built?: boolean
  readonly cost?: readonly number[]
  readonly requiredBuildingId?: number
}

export interface FortFamily {
  readonly level: number
  readonly count?: number | undefined
  readonly label?: string
  readonly variants: readonly FortUnit[]
}

export interface FortArmy {
  readonly slots?: readonly ({ readonly id?: number } | null)[]
}

export interface FortBuilding {
  readonly id: number
  readonly name?: string
}

export interface FortState {
  readonly turn?: boolean
  readonly resources?: readonly number[]
  readonly resourceTypes?: readonly string[]
  readonly armies?: readonly FortArmy[]
  readonly buildings?: readonly FortBuilding[]
  readonly fortFamilies?: readonly FortFamily[]
  readonly fortRows?: readonly FortUnit[]
  readonly recruits?: readonly FortUnit[]
  previewUnits?: readonly PreviewUnit[]
}

export function recruitmentFamilies({
  fortFamilies,
  fortRows,
  recruits,
}: Pick<
  FortState,
  'fortFamilies' | 'fortRows' | 'recruits'
>): readonly FortFamily[] {
  if (fortFamilies?.length) return fortFamilies
  const rows = fortRows || []
  return rows.map(({ level, count }) => {
    const sameLevel = (unit: FortUnit) => unit.level === level
    const variants = (recruits || [])
      .filter(sameLevel)
      .map((unit, rank) => ({ ...unit, rank, built: true }))
    return {
      level,
      count,
      variants: variants.length ? variants : rows.filter(sameLevel).slice(0, 1),
    }
  })
}

export function recruitMaximum(
  unit: FortUnit | null | undefined,
  resources: readonly number[] = [],
): number {
  if (!unit?.built) return 0
  let count = Math.max(0, Math.floor(unit.count || 0))
  for (const [index, cost] of (unit.cost || []).entries())
    if (cost > 0)
      count = Math.min(count, Math.floor((resources[index] || 0) / cost))
  return count
}
