import { finiteNumber } from './creature-combat-traits.mjs'
import type { CombatUnit } from './creature-combat-traits.mjs'
import type { StackScore, StackTag } from './creature-power.mjs'
import type { TeamNote } from './creature-team-compatibility.mjs'

export type ExchangeVerdict = 'recommended' | 'neutral' | 'not-recommended'

export interface ScoredStack {
  readonly unit: CombatUnit
  readonly score: StackScore
}

export interface ComparisonRow {
  readonly key: string
  readonly label: string
  readonly candidateDisplay: string
  readonly targetDisplay: string
  readonly diff: 'better' | 'equal' | 'worse'
  readonly highlight?: true
}

interface Measure {
  readonly key: string
  readonly label: string
  readonly value: (stack: ScoredStack) => number
  readonly display: (stack: ScoredStack) => string
  readonly missing?: number
}

export const localeOf = (french: boolean): string =>
  french ? 'fr-FR' : 'en-US'

function comparisonReasons(
  candidate: ScoredStack,
  target: ScoredStack,
  french: boolean,
): string[] {
  const reasons: string[] = []
  const damage = candidate.score.roundDamage
  const targetDamage = target.score.roundDamage
  const health = candidate.score.totalHealth
  const targetHealth = target.score.totalHealth
  const speed = finiteNumber(candidate.unit.speed)
  const targetSpeed = finiteNumber(target.unit.speed)
  if (damage > targetDamage * 1.15)
    reasons.push(
      french ? 'dégâts par tour supérieurs' : 'higher damage per turn',
    )
  else if (damage < targetDamage * 0.85)
    reasons.push(
      french ? 'dégâts par tour inférieurs' : 'lower damage per turn',
    )

  if (health > targetHealth * 1.15)
    reasons.push(french ? 'plus de PV cumulés' : 'more total HP')
  else if (health < targetHealth * 0.85)
    reasons.push(french ? 'moins de PV cumulés' : 'less total HP')

  if (speed >= targetSpeed + 2) reasons.push(french ? 'plus rapide' : 'faster')
  else if (speed <= targetSpeed - 2)
    reasons.push(french ? 'plus lent' : 'slower')

  if (candidate.score.attacksPerTurn > target.score.attacksPerTurn)
    reasons.push(french ? 'plus de frappes par tour' : 'more strikes per turn')

  return reasons
}

function overallEffect(verdict: string, french: boolean): string {
  if (verdict === 'recommended')
    return french
      ? 'Renforce la puissance globale de votre armée.'
      : 'Strengthens your overall army power.'

  if (verdict === 'neutral')
    return french
      ? 'Puissance globale très proche de la troupe actuelle.'
      : 'Overall power is very close to your current stack.'

  return french
    ? 'Réduirait la puissance globale de votre armée.'
    : 'Would reduce your overall army power.'
}

export function whySummary(
  candidate: ScoredStack,
  target: ScoredStack | null,
  notes: readonly TeamNote[],
  verdict: ExchangeVerdict,
  french: boolean,
): string {
  const points = target ? comparisonReasons(candidate, target, french) : []
  for (const note of notes)
    if (note.kind === 'good' || note.kind === 'warn')
      points.push(note.text.charAt(0).toLowerCase() + note.text.slice(1))

  if (!points.length) return overallEffect(verdict, french)

  const text = points.slice(0, 3).join(', ')

  return text.charAt(0).toUpperCase() + text.slice(1) + '.'
}

function formatEffects(score: StackScore, french: boolean): string {
  const labels: Readonly<Record<StackTag, string>> = {
    shooter: french ? 'Tireur' : 'Shooter',
    flying: french ? 'Vol' : 'Flying',
    noRetaliation: french ? 'Sans riposte' : 'No retaliation',
    allAdjacent: french ? 'Circulaire' : 'All adjacent',
    mindImmune: french ? 'Immun. esprit' : 'Mind immune',
    chargeImmune: french ? 'Anti-charge' : 'Charge immune',
    multiAttack: french ? 'Frappes multiples' : 'Multiple strikes',
    attackSpell: french ? 'Magie de combat' : 'Combat magic',
  }
  const parts = score.tags.map((tag) => labels[tag])
  if (score.conditional)
    parts.push(french ? 'Effets conditionnels' : 'Conditional effects')

  return parts.length ? parts.join(', ') : '—'
}

const damageRange = (unit: CombatUnit): string =>
  `${finiteNumber(unit.damageMin, 1)}–${finiteNumber(unit.damageMax, 1)}`

const damageMeasure = (french: boolean): Measure => ({
  key: 'damage',
  label: french ? 'Dégâts / unité' : 'Damage / unit',
  value: ({ unit }) =>
    (finiteNumber(unit.damageMin, 1) + finiteNumber(unit.damageMax, 1)) / 2,
  display: ({ unit }) => damageRange(unit),
})

const effectsMeasure = (french: boolean): Measure => ({
  key: 'effects',
  label: french ? 'Effets' : 'Effects',
  value: ({ score }) => score.effectsMultiplier,
  display: ({ score }) => formatEffects(score, french),
  missing: 1,
})

function comparisonMeasures(french: boolean): readonly Measure[] {
  const locale = localeOf(french)

  const whole = (value: number): string =>
    Math.round(value).toLocaleString(locale)

  const rate = (value: number): string =>
    value.toLocaleString(locale, { maximumFractionDigits: 2 })

  const measure = (
    key: string,
    frenchLabel: string,
    englishLabel: string,
    value: Measure['value'],
    format = whole,
  ): Measure => ({
    key,
    label: french ? frenchLabel : englishLabel,
    value,
    display: (stack) => format(value(stack)),
  })

  const count: Measure['value'] = ({ unit }) => finiteNumber(unit.count)

  return [
    measure(
      'score',
      'Puissance estimée',
      'Estimated power',
      ({ score }) => score.total,
    ),
    measure('count', 'Effectif', 'Count', count, (value) => `×${whole(value)}`),
    measure(
      'totalDamage',
      'Dégâts / frappe',
      'Damage / strike',
      ({ score }) => score.totalDamage,
    ),
    measure(
      'attacks',
      'Frappes / tour',
      'Strikes / turn',
      ({ score }) => score.attacksPerTurn,
      rate,
    ),
    measure(
      'roundDamage',
      'Dégâts bruts / tour',
      'Raw damage / turn',
      ({ score }) => score.roundDamage,
    ),
    measure(
      'magicDamage',
      'Dont magie',
      'Including magic',
      ({ score }) => score.magicRoundDamage,
    ),
    measure(
      'totalHealth',
      'PV totaux',
      'Total health',
      ({ score }) => score.totalHealth,
    ),
    measure('attack', 'Attaque', 'Attack', ({ unit }) =>
      finiteNumber(unit.attack),
    ),
    measure('defense', 'Défense', 'Defense', ({ unit }) =>
      finiteNumber(unit.defense),
    ),
    damageMeasure(french),
    measure('health', 'PV / unité', 'Health / unit', ({ unit }) =>
      finiteNumber(unit.health),
    ),
    measure('speed', 'Vitesse', 'Speed', ({ unit }) =>
      finiteNumber(unit.speed),
    ),
    effectsMeasure(french),
  ]
}

function compareValues(own: number, other: number): ComparisonRow['diff'] {
  if (own > other) return 'better'

  return own < other ? 'worse' : 'equal'
}

export function comparisonRows(
  candidate: ScoredStack,
  target: ScoredStack | null,
  french: boolean,
): ComparisonRow[] {
  return comparisonMeasures(french).map(
    ({ key, label, value, display, missing = 0 }) => {
      const own = value(candidate)
      const other = target ? value(target) || missing : own

      return {
        key,
        label,
        candidateDisplay: display(candidate),
        targetDisplay: target ? display(target) : '—',
        diff: compareValues(own, other),
        ...(key === 'score' ? { highlight: true } : {}),
      }
    },
  )
}

export function detailReasons(
  { unit, score }: ScoredStack,
  target: ScoredStack | null,
  notes: readonly TeamNote[],
  french: boolean,
): string[] {
  const attack = finiteNumber(unit.attack)
  const defense = finiteNumber(unit.defense)
  const damage = damageRange(unit)
  const health = finiteNumber(unit.health)
  const speed = finiteNumber(unit.speed)
  const count = finiteNumber(unit.count)
  const power = score.total.toLocaleString(localeOf(french))
  const reasons = [
    french
      ? `Stats : ATQ ${attack} · DEF ${defense} · DÉG ${damage} · PV ${health} · VIT ${speed}`
      : `Stats: ATK ${attack} · DEF ${defense} · DMG ${damage} · HP ${health} · SPD ${speed}`,
    french
      ? `Effectif : ×${count} (score puissance ${power})`
      : `Count: ×${count} (power score ${power})`,
  ]
  if (score.tags.length || score.abilityCount > 0)
    reasons.push(
      (french ? 'Effets : ' : 'Effects: ') + formatEffects(score, french),
    )

  if (target) {
    const targetPower = target.score.total.toLocaleString(localeOf(french))
    reasons.push(
      french
        ? `Comparé à : ${target.unit.name} ×${target.unit.count} (score ${targetPower})`
        : `Compared to: ${target.unit.name} ×${target.unit.count} (score ${targetPower})`,
    )
  }

  for (const note of notes) reasons.push(note.text)

  return reasons
}
