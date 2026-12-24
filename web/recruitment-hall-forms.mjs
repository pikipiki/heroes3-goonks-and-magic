import { stockText } from './recruitment-hall-markup.mjs'
import { required } from './required-value.mjs'
export const listOf = (root) => root.querySelector('.hall-families')
export const formsOf = (panel) => panel.querySelectorAll('[data-family-select]')
export const formUnit = (button) => Number(button.dataset['familySelect'])
export function markSelectedForm(panel, selectedId) {
  for (const button of formsOf(panel)) {
    const active = String(formUnit(button) === selectedId)
    if (button.getAttribute('aria-pressed') !== active)
      button.setAttribute('aria-pressed', active)
    const canvas = required(button.querySelector('canvas'), 'creature canvas')
    if (canvas.dataset['hallActive'] !== active)
      canvas.dataset['hallActive'] = active
  }
}
export function showStock(panel, families) {
  for (const { level, count } of families) {
    const line = panel.querySelector(`[data-family-stock="${level}"]`)
    const text = stockText(count)
    if (line && line.textContent !== text) line.textContent = text
  }
}
