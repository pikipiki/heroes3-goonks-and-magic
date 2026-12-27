import { getLanguage } from './locale-state.mjs'
import { creatureStatDisplayRows } from './ui/data-display.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  AbilityFragment,
  AbilityLine,
  RecruitNarrativeProps,
} from '../components/creature/RecruitNarrative/RecruitNarrative.types.js'
import type { CreatureInspectionDescriptionProps } from '../components/creature/CreatureInspectionDescription/CreatureInspectionDescription.types.js'
import type { ShownUnit, ViewUnit } from './creature-view-state.mjs'

const INSPECTION_FIELDS = [
  'attack',
  'defense',
  'damage',
  'health',
  'speed',
  'currentHealth',
  'remainingShots',
  'remainingRetaliations',
]

function naturalTraits(unit: ShownUnit): string {
  const language = getLanguage()
  const { flying, undead, nonLiving } = unit?.nativeFlags || {}
  const parts: string[] = []
  if (typeof flying === 'boolean') {
    const movementKey = flying
      ? 'creatureDetail.flight'
      : 'creatureDetail.ground'
    parts.push(readMessage(movementKey, language))
  }

  if (typeof unit?.shooter === 'boolean') {
    const attackKey = unit.shooter
      ? 'creatureDetail.ranged'
      : 'creatureDetail.melee'
    parts.push(readMessage(attackKey, language))
  }

  if (undead) {
    parts.push(readMessage('creatureDetail.undead', language))
  }

  if (nonLiving) {
    parts.push(readMessage('creatureDetail.nonLiving', language))
  }

  return parts.join(' ')
}

function spellLabel({
  name,
  turns,
}: NonNullable<ViewUnit['spellEffects']>[number]): string {
  const language = getLanguage()
  const roundsLabel = readMessage('creatureDetail.rounds', language)
  const duration =
    turns <= 0
      ? readMessage('creatureDetail.permanent', language)
      : `${turns} ${roundsLabel}`

  return `${name ?? ''} · ${duration}`
}

function activeSpells(
  unit: ShownUnit,
): CreatureInspectionDescriptionProps['spells'] {
  if (!unit?.inCombat || !unit.spellEffects?.length) {
    return null
  }

  const heading = readMessage('creatureDetail.activeSpells', getLanguage())
  const effects = unit.spellEffects.map(spellLabel)

  return { heading, effects }
}

export function inspectionDescription(
  unit: ShownUnit,
): CreatureInspectionDescriptionProps {
  const language = getLanguage()
  const fallback = readMessage('creatureDetail.fallback', language)
  const preferred = unit?.description || naturalTraits(unit)
  const description = preferred || fallback
  const rows = creatureStatDisplayRows(unit ?? {}, INSPECTION_FIELDS)
  const abilityHeading = readMessage('recruitment.abilities', language)
  const emptyAbilityLabel = readMessage('recruitment.noAbilities', language)
  const abilities = abilityLines(unit?.abilities)
  const spells = activeSpells(unit)

  return {
    rows,
    description,
    abilityHeading,
    emptyAbilityLabel,
    abilities,
    spells,
  }
}

const ABILITY_EMPHASIS = /\{([^{}]+)\}/u

function abilityFragment(text: string, index: number): AbilityFragment {
  const emphasis = index % 2 === 1

  return { text, emphasis }
}

function recruitAbilityLine(abilityText: string, index: number): AbilityLine {
  const label = String(index)
  const portions = abilityText.split(ABILITY_EMPHASIS)
  const fragments = portions.map(abilityFragment)

  return { label, fragments }
}

export function abilityLines(
  abilities: readonly string[] | null | undefined,
): readonly AbilityLine[] {
  const lines = abilities?.map(recruitAbilityLine) ?? []

  return lines
}

export function recruitNarrative(unit: ShownUnit): RecruitNarrativeProps {
  const language = getLanguage()
  const flying = unit?.nativeFlags?.flying
  const movementKey = flying ? 'recruitment.flying' : 'recruitment.ground'
  const movementLabel =
    typeof flying === 'boolean' ? readMessage(movementKey, language) : undefined
  const rangedLabel = unit?.shooter
    ? readMessage('recruitment.ranged', language)
    : undefined
  const description = unit?.description || undefined
  const abilityHeading = readMessage('recruitment.abilities', language)
  const emptyAbilityLabel = readMessage('recruitment.noAbilities', language)
  const abilities = abilityLines(unit?.abilities)

  const narrative = {
    ...(movementLabel === undefined ? {} : { movementLabel }),
    ...(rangedLabel === undefined ? {} : { rangedLabel }),
    ...(description === undefined ? {} : { description }),
    abilityHeading,
    emptyAbilityLabel,
    abilities,
  }

  return narrative
}
