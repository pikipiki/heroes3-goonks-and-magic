import { getLanguage } from './locale-state.mjs'
import { creaturePurchasePrices } from './resource-prices.mjs'
import { escapeUI } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
export const speak = (french, english) =>
  getLanguage() === 'fr' ? french : english
export const textList = (texts) =>
  `<ul>${texts.map((text) => `<li>${escapeUI(text).replace(/\{([^{}]+)\}/g, '<strong>$1</strong>')}</li>`).join('')}</ul>`
export function abilitySection(abilities) {
  if (!abilities?.length)
    return `<p class="creature-no-abilities">${speak('Aucune capacité spéciale.', 'No special abilities.')}</p>`
  return `<section class="creature-abilities"><h4>${speak('Capacités spéciales', 'Special abilities')}</h4>${textList(abilities)}</section>`
}
function naturalTraits(unit) {
  const { flying, undead, nonLiving } = unit?.nativeFlags || {}
  const parts = []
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
const creatureNarrative = (unit) =>
  `<p class="creature-description">${escapeUI(
    unit?.description ||
      naturalTraits(unit) ||
      speak(
        'Les caractéristiques ci-dessus décrivent cette créature.',
        'The attributes above describe this creature.',
      ),
  )}</p>`
function activeSpells(unit) {
  if (!unit?.inCombat || !unit.spellEffects?.length) return ''
  const effects = unit.spellEffects.map(({ name, turns }) => {
    const duration =
      turns <= 0 ? 'permanent' : `${turns} ${speak('tours', 'rounds')}`
    return `<li>${escapeUI(name)} · ${duration}</li>`
  })
  return `<section class="creature-abilities"><h4>${speak('Sorts actifs', 'Active spells')}</h4><ul>${effects.join('')}</ul></section>`
}
export const inspectionNarrative = (unit) =>
  `<div class="creature-narrative" data-creature-tab-content>${creatureNarrative(unit)}<div class="creature-inspection__abilities">${abilitySection(unit?.abilities)}${activeSpells(unit)}</div></div>`
const ABILITY_EMPHASIS = /\{([^{}]+)\}/u
function abilityFragment(text, index) {
  const emphasis = index % 2 === 1
  return { text, emphasis }
}
function recruitAbilityLine(abilityText, index) {
  const label = String(index)
  const portions = abilityText.split(ABILITY_EMPHASIS)
  const fragments = portions.map(abilityFragment)
  return { label, fragments }
}
export function recruitNarrative(unit) {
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
  const abilities = unit?.abilities?.map(recruitAbilityLine) ?? []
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
export function creaturePrices(
  { cost = [] },
  quantity = 1,
  resourceTypes = [],
) {
  return creaturePurchasePrices({ values: cost, quantity, resourceTypes })
    .map(({ name, picture, amount }) => {
      const label = escapeUI(name)
      const icon = picture
        ? `<img src="${escapeUI(picture)}" alt="${label}">`
        : `<span>${label}</span>`
      return `<span class="creature-price">${icon}<span>${amount}</span></span>`
    })
    .join('')
}
