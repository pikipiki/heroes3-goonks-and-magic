import { createUIElement, renderMarkup } from './ui/material-components.mjs'
import type { ArmyTexts } from './army-panel-texts.mjs'
import type { TransferHero, TransferStack } from './army-transfer.mjs'

export interface ArmyUnit extends TransferStack {
  readonly name: string
}

export interface Army extends TransferHero {
  readonly name: string
  readonly slots?: readonly (ArmyUnit | null | undefined)[] | null
}

export type TroopPortrait = (unit: ArmyUnit) => string

export interface ArmySlot {
  readonly button: HTMLButtonElement
  readonly army: number
  readonly slot: number
  artKey: string
  unitKey: string
}

const emptyArt = '<span class="army-empty" aria-hidden="true">＋</span>'

const artKeyOf = (unit: ArmyUnit | null) =>
  unit ? `${unit.id ?? ''}|${unit.name}` : ''

export const unitKeyOf = (unit: ArmyUnit | null): string =>
  unit ? `${artKeyOf(unit)}|${unit.count}` : ''

const countOf = (unit: ArmyUnit | null) => (unit ? String(unit.count) : '')

function describeSlot(
  button: HTMLButtonElement,
  army: Army,
  slot: number,
  texts: ArmyTexts,
): void {
  const unit = army.slots?.[slot]
  const content = unit
    ? `${unit.name}, ${unit.count} ${texts.creatures}`
    : texts.emptySlot
  button.setAttribute(
    'aria-label',
    `${army.name}, ${texts.slot} ${slot + 1} : ${content}`,
  )
}

export function createArmySlot(
  army: Army,
  slot: number,
  texts: ArmyTexts,
  portrait: TroopPortrait,
): ArmySlot {
  const unit = army.slots?.[slot] || null
  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'army-troop'
  button.dataset['army'] = String(army.id)
  button.dataset['slot'] = String(slot)
  button.toggleAttribute('data-empty', !unit)
  button.setAttribute('aria-pressed', 'false')
  describeSlot(button, army, slot, texts)
  const art = document.createElement('span')
  art.className = 'army-slot-art'
  renderMarkup(art, unit ? portrait(unit) : emptyArt)
  const name = document.createElement('span')
  name.className = 'army-slot-name'
  name.textContent = unit ? unit.name : texts.empty
  const count = document.createElement('strong')
  count.className = 'army-slot-count'
  count.textContent = countOf(unit)
  art.append(count)
  button.append(art, name)

  return {
    button,
    army: army.id,
    slot,
    artKey: artKeyOf(unit),
    unitKey: unitKeyOf(unit),
  }
}

function refreshArt(
  entry: ArmySlot,
  unit: ArmyUnit | null,
  portrait: TroopPortrait,
): void {
  const art = entry.button.querySelector('.army-slot-art')
  if (!art) return

  const count = art.querySelector('.army-slot-count')
  const artKey = artKeyOf(unit)
  if (entry.artKey !== artKey) {
    entry.artKey = artKey
    renderMarkup(art, unit ? portrait(unit) : emptyArt)
    if (count) art.append(count)
  }

  if (count) count.textContent = countOf(unit)
}

export function refreshArmySlot(
  entry: ArmySlot,
  army: Army,
  texts: ArmyTexts,
  portrait: TroopPortrait,
): void {
  const { button, slot } = entry
  const unit = army.slots?.[slot] || null
  const unitKey = unitKeyOf(unit)
  if (entry.unitKey === unitKey) return

  entry.unitKey = unitKey
  button.toggleAttribute('data-empty', !unit)
  describeSlot(button, army, slot, texts)
  const name = button.querySelector('.army-slot-name')
  refreshArt(entry, unit, portrait)
  if (name) name.textContent = unit ? unit.name : texts.empty
}
