import { stockText } from './recruitment-hall-markup.mjs'
import type { RecruitmentFamily } from './recruitment-stock.mjs'
import { required } from './required-value.mjs'

export const listOf = (root: Element) =>
  root.querySelector<HTMLElement>('.hall-families')

export const formsOf = (panel: Element) =>
  panel.querySelectorAll<HTMLButtonElement>('[data-family-select]')

export const formUnit = (button: HTMLElement) =>
  Number(button.dataset['familySelect'])

export function markSelectedForm(
  panel: Element,
  selectedId: number | null,
): void {
  for (const button of formsOf(panel)) {
    const active = String(formUnit(button) === selectedId)
    if (button.getAttribute('aria-pressed') !== active)
      button.setAttribute('aria-pressed', active)

    const canvas = required(button.querySelector('canvas'), 'creature canvas')
    if (canvas.dataset['hallActive'] !== active)
      canvas.dataset['hallActive'] = active
  }
}

export function showStock(
  panel: Element,
  families: readonly RecruitmentFamily[],
): void {
  for (const { level, count } of families) {
    const line = panel.querySelector(`[data-family-stock="${level}"]`)
    const text = stockText(count)
    if (line && line.textContent !== text) line.textContent = text
  }
}
