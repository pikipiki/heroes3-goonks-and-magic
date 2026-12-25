import type { PreviewUnit } from './creature-preview-source.mjs'

export interface HallUnit {
  readonly id: number
  readonly level: number
  readonly rank?: number
  readonly key?: string
  readonly name?: string | null
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
  readonly built?: boolean
  readonly count?: number
  readonly cost?: readonly number[]
  readonly requiredBuildingId?: number
}

export interface RecruitmentFamily {
  readonly level: number
  readonly label?: string
  readonly count?: number | undefined
  readonly variants: readonly HallUnit[]
}

export interface FamilySource {
  readonly fortFamilies?: readonly RecruitmentFamily[] | null
  readonly fortRows?: readonly HallUnit[] | null
  readonly recruits?: readonly HallUnit[] | null
}

export interface HallState extends FamilySource {
  readonly turn?: unknown
  readonly resources?: readonly number[]
  readonly resourceTypes?: unknown
  readonly armies?: readonly {
    readonly slots?: readonly ({ readonly id: number } | null | undefined)[]
  }[]
  readonly buildings?: readonly { readonly id: number }[]
  previewUnits?: readonly PreviewUnit[]
}

export function recruitmentFamilies(
  state: FamilySource,
): readonly RecruitmentFamily[] {
  if (state.fortFamilies?.length) return state.fortFamilies

  const fortRows = state.fortRows || []
  const recruits = state.recruits || []

  return fortRows.map(({ level, count }) => {
    const variants = recruits
      .filter((unit) => unit.level === level)
      .map((unit, rank) => ({ ...unit, rank, built: true }))

    return {
      level,
      count,
      variants: variants.length
        ? variants
        : fortRows.filter((unit) => unit.level === level).slice(0, 1),
    }
  })
}

export function recruitMaximum(
  unit: Pick<HallUnit, 'built' | 'count' | 'cost'> | null | undefined,
  resources: readonly number[] = [],
): number {
  if (!unit?.built) return 0

  let count = Math.max(0, Math.floor(unit.count || 0))
  for (const [index, cost] of (unit.cost || []).entries())
    if (cost > 0)
      count = Math.min(count, Math.floor((resources[index] || 0) / cost))

  return count
}

export const findUnit = (
  families: readonly RecruitmentFamily[],
  unitId: number | null,
) =>
  families
    .flatMap((family) => family.variants)
    .find((unit) => unit.id === unitId)

export const signatureOf = (families: readonly RecruitmentFamily[]) =>
  JSON.stringify(
    families.map(({ level, label, variants }) => [
      level,
      label,
      variants.map((unit) => [unit.id, unit.built, unit.name]),
    ]),
  )

export function preferredUnit(
  families: readonly RecruitmentFamily[],
): HallUnit | undefined {
  const family =
    families.find(({ variants }) => variants.some((unit) => unit.built)) ||
    families[0]

  return (
    family?.variants.filter((unit) => unit.built).at(-1) || family?.variants[0]
  )
}

export function missingBuildingOf(
  { buildings = [] }: Pick<HallState, 'buildings'>,
  { built, requiredBuildingId }: HallUnit,
): number | undefined {
  return built
    ? undefined
    : buildings.find((building) => building.id === requiredBuildingId)?.id
}
