import { getLanguage } from './locale-state.mjs'
import {
  readMessage,
  showCreatureSheetHeading,
  showRecruitNarrative,
  showRecruitEconomy,
} from './ui/mui-runtime.mjs'
import { renderOnce } from './creature-view-markup.mjs'
import type { PreviewCanvas } from './creature-view-paint.mjs'
import type { CreatureViewState, ShownUnit } from './creature-view-state.mjs'
import {
  creaturePrices,
  recruitNarrative,
  speak,
} from './creature-view-texts.mjs'
import { required } from './required-value.mjs'
import { creatureStatsMarkup } from './ui/material-components.mjs'

const shownTitles = new WeakMap<Element, string>()
const shownCounts = new WeakMap<Element, number>()
const shownDescriptions = new WeakMap<Element, string>()

const partOf = (panel: Element, selector: string) =>
  required(panel.querySelector<HTMLElement>(selector), selector)

function refreshPicture(canvas: PreviewCanvas | undefined, unit: ShownUnit) {
  const unitId = String(unit?.id)
  if (!canvas || canvas.dataset['previewCreature'] === unitId) return

  canvas.dataset['previewCreature'] = unitId
  canvas._previewVersion = null
  canvas.setAttribute('aria-label', `Animated ${unit?.name || ''}`)
}

function refreshTitle(panel: Element, unit: ShownUnit) {
  const title = partOf(panel, '.creature-view-head h2')
  const name = unit?.name || ''
  if (shownTitles.get(title) === name) return

  shownTitles.set(title, name)
  showCreatureSheetHeading(title, { name })
}

function refreshDescription(panel: Element, unit: ShownUnit) {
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

function refreshChoices(
  panel: Element,
  { previewUnits }: CreatureViewState,
  unit: ShownUnit,
) {
  for (const button of panel.querySelectorAll<HTMLElement>('[data-variant]')) {
    const choice = previewUnits?.[Number(button.dataset['variant'])]
    const pressed = String(choice?.id === unit?.id)
    if (button.getAttribute('aria-pressed') !== pressed)
      button.setAttribute('aria-pressed', pressed)
  }
}

function refreshStock(panel: Element, availableCount: number): void {
  const economy = partOf(panel, '.recruit-economy')
  if (shownCounts.get(economy) === availableCount) {
    return
  }

  const stockLabel = readMessage('recruitment.availableStock', getLanguage())
  showRecruitEconomy(economy, { stockLabel, availableCount })
  shownCounts.set(economy, availableCount)
}

export function refreshPurchase(
  panel: Element,
  canvas: PreviewCanvas | undefined,
  state: CreatureViewState,
  unit: ShownUnit,
): void {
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

export function refreshPrice(
  panel: Element,
  state: CreatureViewState,
  unit: ShownUnit,
): void {
  const price = panel.querySelector('.featured-price')
  if (price)
    renderOnce(
      price,
      `<span>${speak('Coût par créature', 'Cost per creature')}</span>${creaturePrices(unit || {}, 1, state.resourceTypes)}`,
    )
}
