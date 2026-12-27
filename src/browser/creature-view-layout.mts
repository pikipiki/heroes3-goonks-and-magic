import { creaturePurchasePrices } from './resource-prices.mjs'
import { creatureStackCount } from './creature-stack-count.mjs'
import {
  CREATURE_PORTRAIT_EDGE,
  creaturePortraitKey,
  creaturePortraitLabel,
  paintCreaturePortrait,
} from './creature-portraits.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  readMessage,
  renderMaterialNodes,
  showCreatureSheetHeading,
  showCreatureUpgrades,
  showRecruitVariants,
} from './ui/mui-runtime.mjs'
import { recruitChoices } from './creature-view-state.mjs'
import {
  inspectionNarrative,
  recruitNarrative,
} from './creature-view-texts.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  creatureStatsMarkup,
  escapeUI,
  renderMarkup,
} from './ui/material-components.mjs'

import type { CreaturePortraitCanvas } from '../components/creature/CreaturePortrait/CreaturePortrait.types.js'
import type { CreatureUpgradeOption } from '../components/creature/CreatureUpgrades/CreatureUpgrades.types.js'
import type {
  CreatureUpgrade,
  CreatureViewState,
  PreviewCreature,
  ShownUnit,
} from './creature-view-state.mjs'
import type { RecruitVariantChoice } from '../components/creature/RecruitVariantCaption/RecruitVariantCaption.types.js'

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

function creatureHeadingCount({
  mode,
  creatureUnit,
  creatureUpgrades,
}: CreatureViewState): number | undefined {
  return creatureStackCount(
    mode,
    creatureUnit?.count,
    creatureUpgrades?.length ?? 0,
  )
}

function creatureHeadingParts({ mode }: CreatureViewState): HTMLElement[] {
  const title = document.createElement('h2')
  if (mode !== 'creature') {
    return [title]
  }

  const language = getLanguage()
  const back = document.createElement('button')
  back.type = 'button'
  back.className = 'primary'
  back.dataset['presentationClose'] = ''
  back.setAttribute(
    'aria-label',
    readMessage('creatureHeading.previousScreen', language),
  )
  back.textContent = readMessage('creatureHeading.back', language)

  return [title, back]
}

export function createCreatureHeader(
  state: CreatureViewState,
  unit: ShownUnit,
): HTMLElement {
  const header = document.createElement('header')
  header.className = 'creature-view-head'
  const contents = creatureHeadingParts(state)
  renderMaterialNodes(header, contents)

  const title = required(header.querySelector('h2'), 'creature heading')
  const name =
    unit?.name || readMessage('creaturePortrait.fallback', getLanguage())
  const stackCount = creatureHeadingCount(state)
  const heading = stackCount === undefined ? { name } : { name, stackCount }
  showCreatureSheetHeading(title, heading)

  return header
}

export const inspectionDescription = (unit: ShownUnit) =>
  `<div class="creature-facts">${creatureStatsMarkup(unit || {}, { fields: inspectionFields })}</div>${inspectionNarrative(unit)}`

export const descriptionPanel = (description: string) =>
  `<div class="creature-inspection__panel" data-creature-detail="description">${description}</div>`

export const purchaseDetails = (unit: ShownUnit) =>
  `<div class="creature-facts">${creatureStatsMarkup(unit || {})}</div><div class="recruit-description">${recruitNarrative(unit)}</div>`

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

function readVariantChoice(
  { creature, index }: Choice,
  unit: ShownUnit,
): RecruitVariantChoice {
  const { upgradeRank } = creature
  const rankLabel = upgradeRank
    ? rankNames[upgradeRank] || String(upgradeRank)
    : undefined
  const creatureName = creature.name ?? ''
  const selected = creature.id === unit?.id
  const portraitId = String(Number(creature.id))
  const portraitKey = creaturePortraitKey(creature)
  const portraitLabel = creaturePortraitLabel(creature)
  const portraitEdge = CREATURE_PORTRAIT_EDGE

  return {
    index,
    selected,
    portraitId,
    portraitKey,
    portraitLabel,
    portraitEdge,
    creatureName,
    rankLabel,
  }
}

function createVariants(choices: readonly Choice[], unit: ShownUnit) {
  const variants = createBox('div', 'recruit-variants')
  const { length } = choices
  variants.style.setProperty('--variant-count', String(length))
  variants.style.setProperty('--variant-rows', String(Math.ceil(length / 2)))
  variants.setAttribute('role', 'group')
  const choicesLabel = readMessage('recruitment.variantChoices', getLanguage())
  variants.setAttribute('aria-label', choicesLabel)
  const variantChoices = choices.map((choice) =>
    readVariantChoice(choice, unit),
  )
  showRecruitVariants(variants, variantChoices)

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
  amount.prepend(createBox('div', 'recruit-economy'))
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

function upgradeOption(
  upgrade: CreatureUpgrade,
  count: number,
  resourceTypes: unknown,
  language: ReturnType<typeof getLanguage>,
): CreatureUpgradeOption {
  const { id: identifier, name = '', affordable, cost } = upgrade
  const unitLabel = `${name} × ${count}`
  const accessibleLabel = readMessage(
    'creatureUpgrade.choose',
    language,
  ).replace('{name}', name)
  const unavailable = !affordable
  const captionKey = unavailable ? 'recruitment.shortage' : 'hillFort.upgrade'
  const caption = readMessage(captionKey, language)
  const portrait: CreaturePortraitCanvas = {
    kind: 'canvas',
    creatureId: String(Number(identifier)),
    creatureKey: creaturePortraitKey(upgrade),
    label: creaturePortraitLabel(upgrade),
  }
  const prices = creaturePurchasePrices({
    values: cost,
    quantity: 1,
    resourceTypes,
  })

  return {
    identifier,
    unitLabel,
    accessibleLabel,
    caption,
    unavailable,
    portrait,
    prices,
  }
}

export function createUpgrades(
  upgrades: readonly CreatureUpgrade[],
  unit: ShownUnit,
  resourceTypes: unknown,
): HTMLElement {
  const panel = createBox('section', 'creature-upgrades')
  const language = getLanguage()
  panel.setAttribute(
    'aria-label',
    readMessage('creatureUpgrade.section', language),
  )
  const heading = readMessage('creatureUpgrade.heading', language)
  const totalCost = readMessage('recruitment.totalCost', language)
  const count = unit?.count ?? 1
  const options = upgrades.map((upgrade) =>
    upgradeOption(upgrade, count, resourceTypes, language),
  )
  showCreatureUpgrades(panel, {
    heading,
    totalCost,
    options,
    paintCanvas: paintCreaturePortrait,
  })

  return panel
}
