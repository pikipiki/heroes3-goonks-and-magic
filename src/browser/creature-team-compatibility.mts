import {
  creatureCombatTraits,
  finiteNumber,
} from './creature-combat-traits.mjs'
import type { CombatUnit } from './creature-combat-traits.mjs'
import { moraleActionFactor, scoreCreatureStack } from './creature-power.mjs'

export interface TeamNote {
  readonly kind: 'good' | 'neutral' | 'warn'
  readonly text: string
}

export interface TeamCompatibility {
  readonly synergyDelta: number
  readonly notes: readonly TeamNote[]
}

type Units = readonly CombatUnit[]

const isLivingWithMorale = (unit: CombatUnit): boolean =>
  !!unit.name && creatureCombatTraits(unit).moraleEnabled

const isUndead = (unit: CombatUnit): boolean =>
  creatureCombatTraits(unit).undead

const isShooter = (unit: CombatUnit): boolean =>
  creatureCombatTraits(unit).flags.shooter

function minArmySpeed(units: Units): number {
  const speeds = units
    .filter((unit) => unit.name && finiteNumber(unit.count) > 0)
    .map((unit) => Math.max(1, finiteNumber(unit.speed, 4)))

  return speeds.length ? Math.min(...speeds) : 0
}

function moraleCompatibility(
  candidate: CombatUnit,
  currentUnits: Units,
  resultingUnits: Units,
  french: boolean,
): TeamCompatibility {
  const hadUndead = currentUnits.some(isUndead)
  const hasUndeadAfter = resultingUnits.some(isUndead)
  const living = resultingUnits.filter(isLivingWithMorale)
  const notes: TeamNote[] = []
  let synergyDelta = 0
  if (hadUndead !== hasUndeadAfter) {
    const step = hadUndead ? 1 : -1
    synergyDelta = Math.round(
      living.reduce((delta, unit) => {
        const before = finiteNumber(unit.morale, hadUndead ? -1 : 0)
        const after = before + step

        return (
          delta +
          scoreCreatureStack(unit).total *
            (Math.sqrt(moraleActionFactor(after) / moraleActionFactor(before)) -
              1)
        )
      }, 0),
    )
    if (living.length)
      notes.push(
        hasUndeadAfter
          ? {
              kind: 'warn',
              text: french
                ? 'Mort-vivant dans une armée vivante (−1 Moral à l’équipe)'
                : 'Undead in a living army (−1 team Morale)',
            }
          : {
              kind: 'good',
              text: french
                ? 'Supprime la pénalité de moral des morts-vivants (+1 Moral)'
                : 'Removes undead morale penalty (+1 Morale)',
            },
      )
  } else if (isUndead(candidate) && living.length) {
    notes.push({
      kind: 'neutral',
      text: french
        ? 'Mort-vivant (pénalité de moral déjà active)'
        : 'Undead (morale penalty already active)',
    })
  } else if (
    currentUnits.some(isLivingWithMorale) &&
    isLivingWithMorale(candidate) &&
    !hadUndead
  ) {
    notes.push({
      kind: 'good',
      text: french
        ? 'Compatible avec le moral de l’équipe'
        : 'Compatible with team morale',
    })
  }

  return { synergyDelta, notes }
}

function speedNotes(
  currentUnits: Units,
  resultingUnits: Units,
  french: boolean,
): readonly TeamNote[] {
  const before = minArmySpeed(currentUnits)
  const after = minArmySpeed(resultingUnits)
  if (before > 0 && after > 0) {
    const difference = after - before
    if (difference <= -2)
      return [
        {
          kind: 'warn',
          text: french
            ? `Ralentit le déplacement sur carte (vitesse min ${before} → ${after})`
            : `Slows map movement (min speed ${before} → ${after})`,
        },
      ]

    if (difference >= 2)
      return [
        {
          kind: 'good',
          text: french
            ? `Accélère le déplacement sur carte (vitesse min ${before} → ${after})`
            : `Boosts map movement (min speed ${before} → ${after})`,
        },
      ]
  }

  return []
}

function shooterNotes(
  candidate: CombatUnit,
  currentUnits: Units,
  resultingUnits: Units,
  french: boolean,
): readonly TeamNote[] {
  const before = currentUnits.filter(isShooter).length
  const after = resultingUnits.filter(isShooter).length
  if (isShooter(candidate) && before === 0)
    return [
      {
        kind: 'good',
        text: french
          ? 'Apporte un premier tireur à l’équipe'
          : 'Adds the army’s first ranged unit',
      },
    ]

  if (before > 0 && after === 0)
    return [
      {
        kind: 'warn',
        text: french
          ? 'Supprimerait votre seul tireur'
          : 'Would remove your only ranged unit',
      },
    ]

  return []
}

export function teamCompatibility(
  candidate: CombatUnit,
  currentUnits: Units,
  resultingUnits: Units,
  french: boolean,
): TeamCompatibility {
  const { synergyDelta, notes } = moraleCompatibility(
    candidate,
    currentUnits,
    resultingUnits,
    french,
  )

  return {
    synergyDelta,
    notes: [
      ...notes,
      ...speedNotes(currentUnits, resultingUnits, french),
      ...shooterNotes(candidate, currentUnits, resultingUnits, french),
    ],
  }
}
