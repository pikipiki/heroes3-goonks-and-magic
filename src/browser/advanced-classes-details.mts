import { artifactPieceName } from './advanced-classes-locales.mjs'
import {
  flatStats,
  roleEffects,
  setNames,
  statNames,
  uniqueEffects,
} from './advanced-classes-names.mjs'
import { required } from './required-value.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { HeroArtifactSetBonusesProps } from '../components/hero/HeroArtifactSetBonuses/HeroArtifactSetBonuses.types.js'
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

function pieceStatus({ equipped, owned }: ArtifactPiece, french: boolean) {
  if (equipped) return french ? 'Équipé' : 'Equipped'

  if (owned) return french ? 'Dans le sac' : 'In backpack'

  return french ? 'À trouver' : 'Missing'
}

function setEffectViews(
  effects: readonly StatEffect[],
  language: Language,
): HeroArtifactSetBonusesProps['current'] {
  return effects.map((effect, index) => {
    const effectKey = `${effect.key}:${index}`
    const label = String(namedEffect(effect, language) ?? '')

    return { key: effectKey, label }
  })
}

export function artifactBonusView(
  artifactSet: ArtifactSet,
  french: boolean,
): HeroArtifactSetBonusesProps {
  const language = french ? 1 : 0
  const locale = french ? 'fr' : 'en'
  const currentTitle = readMessage('artifactSets.current', locale)
  const emptyLabel = readMessage('artifactSets.empty', locale)
  const active = artifactSet.active ?? []
  const current = setEffectViews(active, language)
  const changed = (artifactSet.next ?? []).filter(
    (effect) =>
      !active.some((prior) => {
        const sameKey = prior.key === effect.key

        return sameKey && prior.amount === effect.amount
      }),
  )
  if (changed.length === 0) {
    return { currentTitle, emptyLabel, current }
  }

  const nextCaption = readMessage('artifactSets.next', locale)
  const title = nextCaption.replace('{pieces}', String(artifactSet.nextCount))
  const effects = setEffectViews(changed, language)
  const next = { title, effects }

  return { currentTitle, emptyLabel, current, next }
}

function artifactSetCardSource(
  artifactSet: ArtifactSet,
  french: boolean,
): HTMLElement {
  const language = french ? 1 : 0
  const locale = french ? 'fr' : 'en'
  const card = document.createElement('article')
  card.className = 'artifact-set-card'
  card.setAttribute('translate', 'no')
  const heading = document.createElement('h3')
  heading.className = 'ui-card-title'
  const names = required(
    setNames[artifactSet.key],
    `artifact set ${artifactSet.key}`,
  )
  heading.textContent = names[language]
  const disclosure = document.createElement('details')
  const summary = document.createElement('summary')
  const equipped = `${artifactSet.equipped}/${artifactSet.pieces.length}`
  summary.textContent = readMessage('artifactSets.equipped', locale).replace(
    '{count}',
    equipped,
  )
  const list = document.createElement('ul')
  for (const piece of artifactSet.pieces) {
    const entry = document.createElement('li')
    const status = document.createElement('span')
    status.className = 'artifact-set-card__status'
    status.textContent = pieceStatus(piece, french)
    entry.append(`${artifactPieceName(piece.name, french)} `, status)
    list.append(entry)
  }

  disclosure.append(summary, list)
  const bonuses = document.createElement('div')
  bonuses.setAttribute('data-artifact-set-bonuses', '')
  card.append(heading, disclosure, bonuses)

  return card
}

export function artifactSetSources(
  sets: readonly ArtifactSet[],
  french: boolean,
): HTMLElement {
  const content = document.createElement('div')
  content.className = 'artifact-set-list'
  content.append(
    ...sets.map((artifactSet) => artifactSetCardSource(artifactSet, french)),
  )

  return content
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
