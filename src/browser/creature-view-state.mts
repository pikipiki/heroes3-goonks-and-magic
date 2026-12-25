import type { CombatUnit } from './creature-combat-traits.mjs'
import type { ExchangeUnit } from './creature-exchange-advisor.mjs'
import type { RankEntry } from './creature-rank-model.mjs'
import { getLanguage } from './locale-state.mjs'
import type { HallState, HallUnit } from './recruitment-stock.mjs'

export interface PreviewRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface SpellEffect {
  readonly name?: string
  readonly turns: number
}

export interface ViewUnit extends CombatUnit {
  readonly id: number
  readonly name?: string
  readonly key?: string
  readonly count?: number
  readonly growth?: number
  readonly cost?: readonly number[]
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
  readonly currentHealth?: number
  readonly remainingShots?: number
  readonly remainingRetaliations?: number
  readonly description?: string
  readonly abilities?: readonly string[] | null
  readonly inCombat?: boolean
  readonly spellEffects?: readonly SpellEffect[]
  readonly experienceEnabled?: boolean
  readonly experienceRank?: number
  readonly experiencePerUnit?: number
  readonly experienceToNextRank?: number
  readonly experienceBonuses?: readonly string[] | null
  readonly experienceRanks?: readonly RankEntry[] | null
}

export interface PreviewCreature extends ViewUnit {
  readonly upgradeRank?: number
  readonly preview?: PreviewRect | null
  readonly previewAtlas?: unknown
  readonly previewKey?: string | number
}

export interface CreatureUpgrade {
  readonly id: number
  readonly name?: string
  readonly key?: string
  readonly cost?: readonly number[]
  readonly affordable?: boolean
}

export interface AdviceState {
  readonly mode?: string
  readonly advisorArmy?: {
    readonly slots?: readonly (ExchangeUnit | null)[] | null
  } | null
  readonly recruitAmount?: number
  readonly recruitMaximum?: number
  readonly advisorCandidateCount?: number
}

export interface CreatureViewState extends HallState, AdviceState {
  readonly creatureUnit?: ViewUnit | null
  readonly recruitUnit?: ViewUnit | null
  readonly creatureUpgrades?: readonly CreatureUpgrade[] | null
  readonly fortRows?: readonly HallUnit[] | null
  previewUnits?: readonly PreviewCreature[]
}

export type ShownUnit = ViewUnit | null | undefined

export const isActiveView = ({ mode }: CreatureViewState) =>
  mode === 'fort' || mode === 'recruit' || mode === 'creature'

export const shownUnit = (state: CreatureViewState): ShownUnit =>
  state.mode === 'creature' ? state.creatureUnit : state.recruitUnit

export const recruitChoices = (
  { previewUnits }: CreatureViewState,
  unit: ShownUnit,
): readonly (PreviewCreature | null | undefined)[] =>
  previewUnits?.length ? previewUnits : [unit]

const inspectionValues = (unit: ShownUnit) => [
  unit?.count,
  unit?.experienceRank,
  unit?.experiencePerUnit,
  unit?.experienceEnabled,
  unit?.experienceToNextRank,
  unit?.experienceBonuses,
  unit?.experienceRanks,
  unit?.shooter,
  unit?.description,
  unit?.abilities,
  unit?.nativeFlags,
  unit?.attack,
  unit?.defense,
  unit?.damageMin,
  unit?.damageMax,
  unit?.health,
  unit?.speed,
  unit?.inCombat,
  unit?.spellEffects,
  unit?.currentHealth,
  unit?.remainingShots,
  unit?.remainingRetaliations,
]

export function viewSignature(
  state: CreatureViewState,
  unit: ShownUnit,
): string {
  const language = getLanguage()
  if (state.mode === 'fort') return JSON.stringify(['fort', language])

  if (state.mode === 'recruit')
    return JSON.stringify([
      'recruit',
      language,
      recruitChoices(state, unit).map((choice) => [
        choice?.id,
        choice?.name,
        choice?.upgradeRank,
      ]),
    ])

  return JSON.stringify([
    state.mode,
    unit?.id,
    (state.previewUnits || []).map(({ id: unitId }) => unitId),
    (state.fortRows || []).map(({ id: unitId, built }) => [unitId, built]),
    ...inspectionValues(unit),
    language,
    (state.creatureUpgrades || []).map(({ id: unitId, cost, affordable }) => [
      unitId,
      cost,
      affordable,
    ]),
  ])
}
