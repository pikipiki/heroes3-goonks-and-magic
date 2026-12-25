import { creaturePortrait } from './creature-portraits.mjs'
import type {
  CreatureUpgrade,
  CreatureViewState,
  PreviewCreature,
  ShownUnit,
} from './creature-view-state.mjs'
import { recruitChoices } from './creature-view-state.mjs'
import {
  creaturePrices,
  inspectionNarrative,
  recruitNarrative,
  speak,
} from './creature-view-texts.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  creatureStatsMarkup,
  escapeUI,
  renderMarkup,
} from './ui/material-components.mjs'

const rankNames = ['', 'I', 'II', 'III', 'IV', 'V', 'VI']
const inspectionFields = [
  'attack',
  'defense',
  'damage',
  'health',
  'speed',
  'currentHealth',
  'remainingShots',
  'remainingRetaliations',
]

function createBox(tag: 'div' | 'section' | 'aside', name: string) {
  const box = createUIElement(tag)
  box.classList.add(name)

  return box
}

const partOf = (root: Element, selector: string) =>
  required(root.querySelector(selector), selector)

function stackCount({
  mode,
  creatureUnit,
  creatureUpgrades,
}: CreatureViewState) {
  const count = creatureUnit?.count
  if (mode !== 'creature' || count === undefined || !(count > 0)) return ''

  if (creatureUpgrades?.length) return ''

  return ` <span class="creature-stack-count">× ${count}</span>`
}

export function headerMarkup(state: CreatureViewState, unit: ShownUnit) {
  if (state.mode === 'fort')
    return `<header class="creature-view-head"><h2>${speak('Salle de recrutement', 'Recruitment hall')}</h2><button class="primary" data-recruit-all>${speak('Tout recruter', 'Recruit all')}</button></header><footer class="hall-return-dock"><button class="back-button" data-presentation-close data-ui-dock-exit>${speak('Retour', 'Back')}</button></footer>`

  const name = escapeUI(unit?.name || speak('Créature', 'Creature'))
  const back =
    state.mode === 'creature'
      ? '<button class="primary" data-presentation-close aria-label="Back to previous screen">← Back</button>'
      : ''

  return `<header class="creature-view-head"><h2>${name}${stackCount(state)}</h2>${back}</header>`
}

export const inspectionDescription = (unit: ShownUnit) =>
  `<div class="creature-facts">${creatureStatsMarkup(unit || {}, { fields: inspectionFields })}</div>${inspectionNarrative(unit)}`

export const descriptionPanel = (description: string) =>
  `<div class="creature-inspection__panel" data-creature-detail="description">${description}</div>`

export const purchaseDetails = (unit: ShownUnit) =>
  `<div class="creature-facts">${creatureStatsMarkup(unit || {})}</div><div class="recruit-description">${recruitNarrative(unit)}</div><div class="recruit-economy"><article class="recruit-stock"><span>${speak('Stock', 'Available')}</span><strong>${unit?.count ?? 0}</strong></article><article class="featured-price"></article></div>`

export function createFeatured(
  unit: ShownUnit,
  details: string,
  { isInspection = false, hasTabs = false } = {},
) {
  const featured = createBox('div', 'featured-creature')
  if (isInspection) featured.classList.add('creature-inspection')

  const variant =
    isInspection && !hasTabs ? ' creature-details--description-only' : ''
  renderMarkup(
    featured,
    `<div class="creature-stage"><canvas data-preview-creature="${unit?.id}" aria-label="Animated ${escapeUI(unit?.name)}"></canvas></div><div class="creature-details${variant}">${details}</div>`,
  )

  return featured
}

interface Choice {
  readonly creature: PreviewCreature
  readonly index: number
}

function orderedChoices(state: CreatureViewState, unit: ShownUnit) {
  const choices: Choice[] = recruitChoices(state, unit).map(
    (creature, index) => ({
      creature: required(creature, 'recruited creature'),
      index,
    }),
  )
  if (choices.every(({ creature }) => creature.upgradeRank))
    choices.sort(
      (first, second) =>
        Number(first.creature.upgradeRank) -
        Number(second.creature.upgradeRank),
    )

  return choices
}

function choiceMarkup({ creature, index }: Choice, unit: ShownUnit) {
  const { upgradeRank } = creature
  const rank = upgradeRank
    ? `<small class="variant-rank">${rankNames[upgradeRank] || upgradeRank}</small>`
    : ''

  return `<button data-variant="${index}" aria-pressed="${creature.id === unit?.id}">${creaturePortrait(creature)}<span class="variant-name">${escapeUI(creature.name)}</span>${rank}</button>`
}

function createVariants(choices: readonly Choice[], unit: ShownUnit) {
  const variants = createBox('div', 'recruit-variants')
  const { length } = choices
  variants.style.setProperty('--variant-count', String(length))
  variants.style.setProperty('--variant-rows', String(Math.ceil(length / 2)))
  variants.setAttribute('role', 'group')
  variants.setAttribute(
    'aria-label',
    speak('Créatures et évolutions', 'Creatures and evolutions'),
  )
  renderMarkup(
    variants,
    choices.map((choice) => choiceMarkup(choice, unit)).join(''),
  )

  return variants
}

export function arrangePurchase(
  panel: HTMLElement,
  featured: HTMLElement,
  amount: Element,
  state: CreatureViewState,
  unit: ShownUnit,
) {
  const choices = orderedChoices(state, unit)
  panel.dataset['variantCount'] = String(choices.length)
  const visual = createBox('div', 'recruit-visual')
  visual.append(partOf(panel, '.creature-stage'))
  if (choices.length > 1) visual.append(createVariants(choices, unit))

  const controls = createBox('section', 'recruit-controls')
  amount.prepend(partOf(panel, '.recruit-economy'))
  controls.append(amount)
  const transaction = createBox('div', 'recruit-transaction')
  transaction.append(controls)
  const context = createBox('div', 'recruit-context')
  context.append(partOf(panel, '.creature-view-head'))
  const sidebar = createBox('aside', 'recruitment-sidebar')
  sidebar.append(context, transaction)
  const details = partOf(panel, '.creature-details')
  featured.style.display = 'contents'
  panel.replaceChildren(featured, visual, details, sidebar)
}

export function createUpgrades(
  upgrades: readonly CreatureUpgrade[],
  unit: ShownUnit,
  resourceTypes: unknown,
) {
  const panel = createBox('section', 'creature-upgrades')
  panel.setAttribute('aria-label', 'Creature upgrades')
  const options = upgrades.map((upgrade) => {
    const name = escapeUI(upgrade.name)

    return `<article class="creature-upgrade"><div class="upgrade-creature">${creaturePortrait(upgrade)}<strong>${name} × ${unit?.count ?? 1}</strong></div><div class="upgrade-price"><span>Total cost</span>${creaturePrices(upgrade, 1, resourceTypes)}</div><button data-upgrade="${upgrade.id}" aria-label="Upgrade to ${name}" ${upgrade.affordable ? '' : 'disabled'}>${upgrade.affordable ? 'Upgrade' : 'Not enough resources'}</button></article>`
  })
  renderMarkup(
    panel,
    `<h3>Upgrade this stack</h3><div class="upgrade-options" style="--upgrade-count:${upgrades.length}">${options.join('')}</div>`,
  )

  return panel
}
