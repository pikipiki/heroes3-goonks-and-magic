import { artifactPieceName } from './advanced-classes-locales.mjs'
import {
  flatStats,
  roleEffects,
  setNames,
  statNames,
  uniqueEffects,
} from './advanced-classes-names.mjs'
import { required } from './required-value.mjs'
import { escapeUI } from './ui/primitives.mjs'
import type { CareerProfile } from './engine/progression-schema.mjs'

type Language = 0 | 1

const EFFECT_SEPARATOR = ' · '

interface StatEffect {
  readonly key: string
  readonly amount: number
}

interface ArtifactPiece {
  readonly name: string
  readonly equipped?: boolean
  readonly owned?: boolean
}

export interface ArtifactSet {
  readonly key: string
  readonly equipped: number
  readonly pieces: readonly ArtifactPiece[]
  readonly active?: readonly StatEffect[] | null
  readonly next?: readonly StatEffect[] | null
  readonly nextCount?: number
}

export interface CareerEffects {
  readonly modifiers: string
  readonly growing: string
  readonly unique: string
}

function namedEffect(
  { key, amount }: StatEffect,
  language: Language,
  commander = false,
) {
  const french = language === 1
  if (key === 'extraCast' && amount === 100)
    return french
      ? 'Un lancer supplémentaire par combat'
      : 'One extra cast per battle'

  if (key === 'extraCast')
    return french
      ? '50 % de chance de gagner un lancer supplémentaire'
      : '50% chance of one extra cast'

  if (key === 'extraAttack')
    return french
      ? '25 % de chance d’attaquer une seconde fois'
      : '25% chance of an extra attack'

  const label = statNames[key]?.[language]
  if (!label) return uniqueEffects[key]?.[language]

  const signed = new Intl.NumberFormat(french ? 'fr-FR' : 'en-US', {
    signDisplay: 'always',
  }).format(amount)
  if (flatStats.has(key) && (!commander || key === 'flatSpeed'))
    return `${label} ${signed}`

  return `${label} ${signed}${french ? ' %' : '%'}`
}

const effectList = (effects: readonly StatEffect[], language: Language) =>
  `<ul>${effects.map((effect) => `<li>${escapeUI(namedEffect(effect, language))}</li>`).join('')}</ul>`

function pieceStatus({ equipped, owned }: ArtifactPiece, french: boolean) {
  if (equipped) return french ? 'Équipé' : 'Equipped'

  if (owned) return french ? 'Dans le sac' : 'In backpack'

  return french ? 'À trouver' : 'Missing'
}

function setCard(set: ArtifactSet, language: Language) {
  const french = language === 1
  const heading = required(setNames[set.key], `artifact set ${set.key}`)
  const pieces = set.pieces.map(
    (piece) =>
      `<li>${escapeUI(artifactPieceName(piece.name, french))} <span class="artifact-set-card__status">${pieceStatus(piece, french)}</span></li>`,
  )
  const activeEffects = set.active ?? []
  const active = activeEffects.length
    ? effectList(activeEffects, language)
    : `<p>${french ? 'Aucun bonus d’ensemble actif.' : 'No active set bonus.'}</p>`
  const changedEffects = (set.next ?? []).filter(
    (effect) =>
      !activeEffects.some(
        (activeEffect) =>
          activeEffect.key === effect.key &&
          activeEffect.amount === effect.amount,
      ),
  )
  const next = changedEffects.length
    ? `<section><h4>${french ? `Nouveaux totaux à ${set.nextCount} pièces` : `Changed totals at ${set.nextCount} pieces`}</h4>${effectList(changedEffects, language)}</section>`
    : ''

  return `<article class="artifact-set-card" translate="no">
   <h3 class="ui-card-title">${heading[language]}</h3>
   <details><summary>${french ? `${set.equipped}/${set.pieces.length} pièces équipées` : `${set.equipped}/${set.pieces.length} equipped`}</summary><ul>${pieces.join('')}</ul></details>
   <div class="artifact-set-card__tiers">
    <section><h4>${french ? 'Bonus actuels' : 'Current bonuses'}</h4>${active}</section>${next}
   </div>
  </article>`
}

export function artifactSetsMarkup(
  sets: readonly ArtifactSet[],
  french: boolean,
) {
  return `<div class="artifact-set-list">${sets.map((set) => setCard(set, french ? 1 : 0)).join('')}</div>`
}

export function careerEffects(
  { role, stats = [], growth = [] }: CareerProfile,
  french: boolean,
): CareerEffects {
  const language = french ? 1 : 0

  return {
    modifiers: stats
      .map((effect) => namedEffect(effect, language, true))
      .join(EFFECT_SEPARATOR),
    growing: growth
      .map((key) => required(statNames[key], `growing stat ${key}`)[language])
      .join(', '),
    unique: roleEffects[String(role)]?.[language] ?? '',
  }
}
