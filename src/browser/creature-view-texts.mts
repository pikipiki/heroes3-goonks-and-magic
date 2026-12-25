import type { ShownUnit, ViewUnit } from './creature-view-state.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  compactResource,
  resourceDescriptors,
  resourceIconURL,
} from './resources.mjs'
import { escapeUI } from './ui/material-components.mjs'

export const speak = (french: string, english: string) =>
  getLanguage() === 'fr' ? french : english

export const textList = (texts: readonly string[]) =>
  `<ul>${texts.map((text) => `<li>${escapeUI(text).replace(/\{([^{}]+)\}/g, '<strong>$1</strong>')}</li>`).join('')}</ul>`

export function abilitySection(
  abilities: readonly string[] | null | undefined,
): string {
  if (!abilities?.length)
    return `<p class="creature-no-abilities">${speak('Aucune capacité spéciale.', 'No special abilities.')}</p>`

  return `<section class="creature-abilities"><h4>${speak('Capacités spéciales', 'Special abilities')}</h4>${textList(abilities)}</section>`
}

function naturalTraits(unit: ShownUnit) {
  const { flying, undead, nonLiving } = unit?.nativeFlags || {}
  const parts: string[] = []
  if (typeof flying === 'boolean')
    parts.push(
      flying
        ? speak('Cette créature peut voler.', 'This creature can fly.')
        : speak(
            'Cette créature se déplace au sol.',
            'This creature moves on the ground.',
          ),
    )

  if (typeof unit?.shooter === 'boolean')
    parts.push(
      unit.shooter
        ? speak('Elle peut attaquer à distance.', 'It can attack at range.')
        : speak('Elle attaque au corps à corps.', 'It attacks in melee.'),
    )

  if (undead) parts.push(speak('Créature mort-vivante.', 'Undead creature.'))

  if (nonLiving)
    parts.push(speak('Créature non vivante.', 'Non-living creature.'))

  return parts.join(' ')
}

const creatureNarrative = (unit: ShownUnit) =>
  `<p class="creature-description">${escapeUI(
    unit?.description ||
      naturalTraits(unit) ||
      speak(
        'Les caractéristiques ci-dessus décrivent cette créature.',
        'The attributes above describe this creature.',
      ),
  )}</p>`

function activeSpells(unit: ShownUnit) {
  if (!unit?.inCombat || !unit.spellEffects?.length) return ''

  const effects = unit.spellEffects.map(({ name, turns }) => {
    const duration =
      turns <= 0 ? 'permanent' : `${turns} ${speak('tours', 'rounds')}`

    return `<li>${escapeUI(name)} · ${duration}</li>`
  })

  return `<section class="creature-abilities"><h4>${speak('Sorts actifs', 'Active spells')}</h4><ul>${effects.join('')}</ul></section>`
}

export const inspectionNarrative = (unit: ShownUnit) =>
  `<div class="creature-narrative" data-creature-tab-content>${creatureNarrative(unit)}<div class="creature-inspection__abilities">${abilitySection(unit?.abilities)}${activeSpells(unit)}</div></div>`

export function recruitNarrative(unit: ShownUnit): string {
  const flying = unit?.nativeFlags?.flying
  const ranged = unit?.shooter
    ? `<span>${speak('Tir à distance', 'Ranged')}</span>`
    : ''
  const traits =
    typeof flying === 'boolean'
      ? `<div class="recruit-traits"><span>${flying ? speak('Volante', 'Flying') : speak('Au sol', 'Ground')}</span>${ranged}</div>`
      : ''
  const description = unit?.description
    ? `<p>${escapeUI(unit.description)}</p>`
    : ''

  return traits + description + abilitySection(unit?.abilities)
}

export function creaturePrices(
  { cost }: Pick<ViewUnit, 'cost'>,
  amount = 1,
  resourceTypes: unknown = [],
): string {
  return resourceDescriptors(cost || [], resourceTypes)
    .filter(({ value }) => value > 0)
    .map((resource) => {
      const name = escapeUI(resource.name)
      const url = resourceIconURL(resource, window.goonkAssetURLs || [])
      const icon = url
        ? `<img src="${escapeUI(url)}" alt="${name}">`
        : `<span>${name}</span>`
      const total = resource.value * amount
      const price =
        resource.key === 'gold'
          ? new Intl.NumberFormat('fr-FR')
              .format(total)
              .replace(/[\u00a0\u202f]/g, ' ')
          : compactResource(total)

      return `<span class="creature-price">${icon}<span>${price}</span></span>`
    })
    .join('')
}
