import { finiteNumber } from './creature-combat-traits.mjs'
import {
  comparisonRows,
  detailReasons,
  whySummary,
} from './creature-exchange-report.mjs'
import { scoreCreatureStack } from './creature-power.mjs'
import { teamCompatibility } from './creature-team-compatibility.mjs'
export { scoreCreatureStack }
const scored = (unit) => ({
  unit,
  score: scoreCreatureStack(unit),
})
const percentOf = (delta, total) =>
  total > 0 ? Math.round((delta / total) * 100) : 100
function mergeAdvice(candidate, target, french) {
  const { unit, score } = target
  const merged = {
    ...unit,
    count: finiteNumber(unit.count) + finiteNumber(candidate.unit.count),
  }
  const netDelta = scoreCreatureStack(merged).total - score.total
  const note = {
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
    deltaPercent: percentOf(netDelta, score.total),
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
function addHeadline(verdict, french) {
  return verdict === 'recommended'
    ? french
      ? 'Conseillé : ajouter dans un emplacement libre'
      : 'Recommended: add to an empty slot'
    : verdict === 'neutral'
      ? french
        ? 'Mitigé : emplacement libre mais impact équipe'
        : 'Mixed: empty slot, but team trade-off'
      : french
        ? 'Déconseillé : pénalise trop votre équipe'
        : 'Not recommended: hurts team synergy'
}
function addBadge(verdict, french) {
  return verdict === 'recommended'
    ? french
      ? 'Ajouter'
      : 'Add'
    : verdict === 'neutral'
      ? french
        ? 'Mitigé'
        : 'Mixed'
      : french
        ? 'Éviter'
        : 'Skip'
}
function addAdvice(candidate, occupied, targetSlot, french) {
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
  const verdict =
    netDelta > 0
      ? 'recommended'
      : netDelta > -total * 0.15
        ? 'neutral'
        : 'not-recommended'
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
function swapHeadline({ unit }, percent, verdict, french) {
  const stack = `${unit.name} ×${unit.count}`
  return verdict === 'recommended'
    ? french
      ? `Conseillé : échanger contre ${stack} (${percent} %)`
      : `Recommended: swap for ${stack} (${percent}%)`
    : verdict === 'neutral'
      ? french
        ? `Équilibré : proche de ${stack} (${percent} %)`
        : `Even trade: similar to ${stack} (${percent}%)`
      : french
        ? `Déconseillé : plus faible que ${stack} (${percent} %)`
        : `Not recommended: weaker than ${stack} (${percent}%)`
}
function swapAdvice(candidate, occupied, french) {
  const best = occupied
    .map((unit) => {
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
  const verdict =
    deltaPercent >= threshold
      ? 'recommended'
      : deltaPercent >= -threshold
        ? 'neutral'
        : 'not-recommended'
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
    shortBadge:
      verdict === 'recommended'
        ? `${percent}%`
        : verdict === 'neutral'
          ? '≈'
          : `${deltaPercent}%`,
    comparison: comparisonRows(candidate, slot, french),
    teamNotes: notes,
    reasons: detailReasons(candidate, slot, notes, french),
  }
}
export function adviseCreatureExchange(unit, heroRoster = [], language = 'fr') {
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
