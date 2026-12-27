import { getLanguage } from './locale-state.mjs'
import {
  readMessage,
  showCreatureSheetHeading,
  showRecruitNarrative,
  showRecruitEconomy,
} from './ui/mui-runtime.mjs'
import { renderOnce } from './creature-view-markup.mjs'
import {
  creaturePrices,
  recruitNarrative,
  speak,
} from './creature-view-texts.mjs'
import { required } from './required-value.mjs'
import { creatureStatsMarkup } from './ui/material-components.mjs'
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
  renderOnce(
    panel.querySelector('.creature-facts'),
    creatureStatsMarkup(unit || {}),
  )
  refreshDescription(panel, unit)
  refreshStock(panel, unit?.count ?? 0)
  refreshChoices(panel, state, unit)
}
export function refreshPrice(panel, state, unit) {
  const price = panel.querySelector('.featured-price')
  if (price)
    renderOnce(
      price,
      `<span>${speak('Coût par créature', 'Cost per creature')}</span>${creaturePrices(unit || {}, 1, state.resourceTypes)}`,
    )
}
