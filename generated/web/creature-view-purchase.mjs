import { getLanguage } from './locale-state.mjs'
import { creaturePurchasePrices } from './resource-prices.mjs'
import { creatureStatRows } from './ui/data-display.mjs'
import {
  readMessage,
  showCreatureSheetHeading,
  showCreatureStats,
  showRecruitCreaturePrice,
  showRecruitNarrative,
  showRecruitEconomy,
} from './ui/mui-runtime.mjs'
import { renderOnce } from './creature-view-markup.mjs'
import { recruitNarrative } from './creature-view-texts.mjs'
import { required } from './required-value.mjs'
const shownTitles = new WeakMap()
const shownCounts = new WeakMap()
const shownDescriptions = new WeakMap()
const partOf = (panel, selector) =>
  required(panel.querySelector(selector), selector)
function refreshPicture(canvas, unit) {
  const unitId = String(unit?.id)
  if (!canvas || canvas.dataset['previewCreature'] === unitId) return
  canvas.dataset['previewCreature'] = unitId
  canvas._previewVersion = null
  canvas.setAttribute('aria-label', `Animated ${unit?.name || ''}`)
}
function refreshTitle(panel, unit) {
  const title = partOf(panel, '.creature-view-head h2')
  const name = unit?.name || ''
  if (shownTitles.get(title) === name) return
  shownTitles.set(title, name)
  showCreatureSheetHeading(title, { name })
}
function refreshDescription(panel, unit) {
  const description = partOf(panel, '.recruit-description')
  const narrative = recruitNarrative(unit)
  const signature = JSON.stringify(narrative)
  if (shownDescriptions.get(description) !== signature) {
    showRecruitNarrative(description, narrative)
    shownDescriptions.set(description, signature)
  }
  const unitId = String(unit?.id)
  const changed = description.dataset['unit'] !== unitId
  if (!changed) return
  description.scrollTop = 0
  description.dataset['unit'] = unitId
}
function refreshChoices(panel, { previewUnits }, unit) {
  for (const button of panel.querySelectorAll('[data-variant]')) {
    const choice = previewUnits?.[Number(button.dataset['variant'])]
    const pressed = String(choice?.id === unit?.id)
    if (button.getAttribute('aria-pressed') !== pressed)
      button.setAttribute('aria-pressed', pressed)
  }
}
function refreshStock(panel, availableCount) {
  const economy = partOf(panel, '.recruit-economy')
  if (shownCounts.get(economy) === availableCount) {
    return
  }
  const stockLabel = readMessage('recruitment.availableStock', getLanguage())
  showRecruitEconomy(economy, { stockLabel, availableCount })
  shownCounts.set(economy, availableCount)
}
export function refreshPurchase(panel, canvas, state, unit) {
  refreshPicture(canvas, unit)
  refreshTitle(panel, unit)
  const rows = creatureStatRows(unit ?? {}).map(
    ([statKey, name, short, value]) => ({
      key: statKey,
      name,
      short,
      value: String(value),
    }),
  )
  renderOnce(
    panel.querySelector('.creature-facts'),
    { rows },
    showCreatureStats,
  )
  refreshDescription(panel, unit)
  refreshStock(panel, unit?.count ?? 0)
  refreshChoices(panel, state, unit)
}
export function refreshPrice(panel, state, unit) {
  const price = panel.querySelector('.featured-price')
  if (!price) {
    return
  }
  const label = readMessage('recruitment.costPerCreature', getLanguage())
  const prices = creaturePurchasePrices({
    values: unit?.cost ?? [],
    quantity: 1,
    resourceTypes: state.resourceTypes,
  })
  renderOnce(price, { label, prices }, showRecruitCreaturePrice)
}
