import { finiteNumber } from './creature-combat-traits.mjs'
import type { CombatUnit } from './creature-combat-traits.mjs'
import {
  comparisonRows,
  detailReasons,
  whySummary,
} from './creature-exchange-report.mjs'
import type {
  ComparisonRow,
  ExchangeVerdict,
} from './creature-exchange-report.mjs'
import { scoreCreatureStack } from './creature-power.mjs'
import type { StackScore } from './creature-power.mjs'
import { teamCompatibility } from './creature-team-compatibility.mjs'
import type {
  TeamCompatibility,
  TeamNote,
} from './creature-team-compatibility.mjs'

export { scoreCreatureStack }

export interface ExchangeUnit extends CombatUnit {
  readonly id?: number | string
  readonly slot?: number | null
}

export interface ExchangeAdvice<Unit extends ExchangeUnit> {
  readonly verdict: ExchangeVerdict
  readonly action: 'add' | 'merge' | 'swap'
  readonly targetSlot: number | null | undefined
  readonly targetUnit: Unit | null
  readonly candidateScore: number
  readonly targetScore: number
  readonly netDelta: number
  readonly deltaPercent: number
  readonly headline: string
  readonly why: string
  readonly shortBadge: string
  readonly comparison: readonly ComparisonRow[]
  readonly teamNotes: readonly TeamNote[]
  readonly reasons: readonly string[]
}

interface Scored<Unit> {
  readonly unit: Unit
  readonly score: StackScore
}

interface SwapOption<Unit> {
  readonly slot: Scored<Unit>
  readonly compatibility: TeamCompatibility
  readonly netDelta: number
  readonly deltaPercent: number
}

const scored = <Unit extends ExchangeUnit>(unit: Unit): Scored<Unit> => ({
  unit,
  score: scoreCreatureStack(unit),
})

const percentOf = (delta: number, total: number): number =>
  total > 0 ? Math.round((delta / total) * 100) : 100

function mergeAdvice<Unit extends ExchangeUnit>(
  candidate: Scored<ExchangeUnit>,
  target: Scored<Unit>,
  french: boolean,
): ExchangeAdvice<Unit> {
  const { unit, score } = target
  const projectedTarget = { ...unit, physicalDamageReduction: undefined }
  const projectedTargetScore = scoreCreatureStack(projectedTarget).total
  const merged = {
    ...projectedTarget,
    count: finiteNumber(unit.count) + finiteNumber(candidate.unit.count),
  }
  const netDelta = scoreCreatureStack(merged).total - projectedTargetScore
  const note: TeamNote = {
    kind: 'good',
    text: french
      ? 'Même créature : renfort gratuit sans prendre d’emplacement'
      : 'Same creature: free reinforcement using no extra slot',
  }

  return {
    verdict: 'recommended',
    action: 'merge',
    targetSlot: unit.slot ?? null,
    targetUnit: unit,
    candidateScore: candidate.score.total,
    targetScore: score.total,
    netDelta,
    deltaPercent: percentOf(netDelta, projectedTargetScore),
    headline: french
      ? `Conseillé : fusionner avec ${unit.name} ×${unit.count}`
      : `Recommended: merge with ${unit.name} ×${unit.count}`,
    why: french
      ? 'Renforce directement la pile existante sans utiliser d’emplacement supplémentaire.'
      : 'Directly reinforces your existing stack using no extra slot.',
    shortBadge: french ? 'Fusion' : 'Merge',
    comparison: comparisonRows(candidate, target, french),
    teamNotes: [note],
    reasons: detailReasons(candidate, target, [note], french),
  }
}

function addHeadline(verdict: ExchangeVerdict, french: boolean): string {
  if (verdict === 'recommended')
    return french
      ? 'Conseillé : ajouter dans un emplacement libre'
      : 'Recommended: add to an empty slot'

  if (verdict === 'neutral')
    return french
      ? 'Mitigé : emplacement libre mais impact équipe'
      : 'Mixed: empty slot, but team trade-off'

  return french
    ? 'Déconseillé : pénalise trop votre équipe'
    : 'Not recommended: hurts team synergy'
}

function addBadge(verdict: ExchangeVerdict, french: boolean): string {
  if (verdict === 'recommended') return french ? 'Ajouter' : 'Add'

  if (verdict === 'neutral') return french ? 'Mitigé' : 'Mixed'

  return french ? 'Éviter' : 'Skip'
}

const gradeVerdict = (
  recommended: boolean,
  acceptable: boolean,
): ExchangeVerdict => {
  if (recommended) return 'recommended'

  return acceptable ? 'neutral' : 'not-recommended'
}

function addAdvice<Unit extends ExchangeUnit>(
  candidate: Scored<ExchangeUnit>,
  occupied: readonly Unit[],
  targetSlot: number | null | undefined,
  french: boolean,
): ExchangeAdvice<Unit> {
  const weakest =
    occupied
      .map(scored)
      .sort((first, second) => first.score.total - second.score.total)[0] ||
    null
  const { synergyDelta, notes } = teamCompatibility(
    candidate.unit,
    occupied,
    [...occupied, candidate.unit],
    french,
  )
  const { total } = candidate.score
  const netDelta = total + synergyDelta
  const verdict = gradeVerdict(netDelta > 0, netDelta > -total * 0.15)

  return {
    verdict,
    action: 'add',
    targetSlot,
    targetUnit: weakest?.unit || null,
    candidateScore: total,
    targetScore: weakest?.score.total || 0,
    netDelta,
    deltaPercent: 100,
    headline: addHeadline(verdict, french),
    why: whySummary(candidate, null, notes, verdict, french),
    shortBadge: addBadge(verdict, french),
    comparison: comparisonRows(candidate, weakest, french),
    teamNotes: notes,
    reasons: detailReasons(candidate, weakest, notes, french),
  }
}

function swapHeadline(
  { unit }: Scored<ExchangeUnit>,
  percent: string,
  verdict: ExchangeVerdict,
  french: boolean,
): string {
  const stack = `${unit.name} ×${unit.count}`
  if (verdict === 'recommended')
    return french
      ? `Conseillé : échanger contre ${stack} (${percent} %)`
      : `Recommended: swap for ${stack} (${percent}%)`

  if (verdict === 'neutral')
    return french
      ? `Équilibré : proche de ${stack} (${percent} %)`
      : `Even trade: similar to ${stack} (${percent}%)`

  return french
    ? `Déconseillé : plus faible que ${stack} (${percent} %)`
    : `Not recommended: weaker than ${stack} (${percent}%)`
}

function swapAdvice<Unit extends ExchangeUnit>(
  candidate: Scored<ExchangeUnit>,
  occupied: readonly Unit[],
  french: boolean,
): ExchangeAdvice<Unit> {
  const best = occupied
    .map((unit): SwapOption<Unit> => {
      const slot = scored(unit)
      const resulting = occupied.map((other) =>
        other === unit ? candidate.unit : other,
      )
      const compatibility = teamCompatibility(
        candidate.unit,
        occupied,
        resulting,
        french,
      )
      const netDelta =
        candidate.score.total - slot.score.total + compatibility.synergyDelta
      const deltaPercent = percentOf(netDelta, slot.score.total)

      return { slot, compatibility, netDelta, deltaPercent }
    })
    .reduce((kept, option) => (option.netDelta > kept.netDelta ? option : kept))
  const { slot, compatibility, netDelta, deltaPercent } = best
  const { notes } = compatibility
  const threshold =
    candidate.score.conditional || slot.score.conditional ? 25 : 8
  const verdict = gradeVerdict(
    deltaPercent >= threshold,
    deltaPercent >= -threshold,
  )
  const percent = `${deltaPercent > 0 ? '+' : ''}${deltaPercent}`

  return {
    verdict,
    action: 'swap',
    targetSlot: slot.unit.slot ?? null,
    targetUnit: slot.unit,
    candidateScore: candidate.score.total,
    targetScore: slot.score.total,
    netDelta,
    deltaPercent,
    headline: swapHeadline(slot, percent, verdict, french),
    why: whySummary(candidate, slot, notes, verdict, french),
    shortBadge: verdict === 'neutral' ? '≈' : `${percent}%`,
    comparison: comparisonRows(candidate, slot, french),
    teamNotes: notes,
    reasons: detailReasons(candidate, slot, notes, french),
  }
}

export function adviseCreatureExchange<Unit extends ExchangeUnit>(
  unit: ExchangeUnit | null | undefined,
  heroRoster: readonly (Unit | null | undefined)[] = [],
  language = 'fr',
): ExchangeAdvice<Unit> | null {
  const french = language === 'fr'
  if (!unit?.name || finiteNumber(unit.count) <= 0) return null

  const candidate = scored(unit)
  const occupied = heroRoster.flatMap((slot) =>
    slot?.name && finiteNumber(slot.count) > 0 ? [slot] : [],
  )
  const sameCreature = occupied.find((slot) =>
    slot.id !== undefined && unit.id !== undefined
      ? slot.id === unit.id
      : slot.name === unit.name,
  )
  if (sameCreature) return mergeAdvice(candidate, scored(sameCreature), french)

  const emptyIndex = heroRoster.findIndex(
    (slot) => !slot?.name || finiteNumber(slot.count) <= 0,
  )
  if (emptyIndex >= 0) {
    const targetSlot = heroRoster[emptyIndex]?.slot ?? emptyIndex

    return addAdvice(candidate, occupied, targetSlot, french)
  }

  if (heroRoster.length < 7) {
    const targetSlot = Array.from({ length: 7 }, (_slot, index) => index).find(
      (index) => !occupied.some((slot) => slot.slot === index),
    )

    return addAdvice(candidate, occupied, targetSlot, french)
  }

  return swapAdvice(candidate, occupied, french)
}
