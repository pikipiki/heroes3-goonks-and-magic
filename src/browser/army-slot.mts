import { createUIElement } from './ui/material-components.mjs'
import type { ArmyTexts } from './army-panel-texts.mjs'
import type { TransferHero, TransferStack } from './army-transfer.mjs'

export interface ArmyUnit extends TransferStack {
  readonly name: string
}

export interface Army extends TransferHero {
  readonly name: string
  readonly slots?: readonly (ArmyUnit | null | undefined)[] | null
}

export type TroopPortrait = (unit: ArmyUnit) => Element | null

export interface ArmySlot {
  readonly button: HTMLButtonElement
  readonly army: number
  readonly slot: number
  artKey: string
  unitKey: string
}

const EMPTY_SLOT_SYMBOL = '＋'

const artKeyOf = (unit: ArmyUnit | null) =>
  unit ? `${unit.id ?? ''}|${unit.name}` : ''

export const unitKeyOf = (unit: ArmyUnit | null): string =>
  unit ? `${artKeyOf(unit)}|${unit.count}` : ''

const countOf = (unit: ArmyUnit | null) => (unit ? String(unit.count) : '')

function artworkOf(
  unit: ArmyUnit | null,
  portrait: TroopPortrait,
): Element | null {
  if (unit) {
    return portrait(unit)
  }

  const empty = document.createElement('span')
  empty.className = 'army-empty'
  empty.setAttribute('aria-hidden', 'true')
  empty.textContent = EMPTY_SLOT_SYMBOL

  return empty
}

function replaceArtwork(
  artHost: Element,
  count: Element | null,
  artwork: Element | null,
): void {
  artHost.replaceChildren()
  if (artwork) {
    artHost.append(artwork)
  }

  if (count) {
    artHost.append(count)
  }
}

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
  const artHost = document.createElement('span')
  artHost.className = 'army-slot-art'
  const name = document.createElement('span')
  name.className = 'army-slot-name'
  name.textContent = unit ? unit.name : texts.empty
  const count = document.createElement('strong')
  count.className = 'army-slot-count'
  count.textContent = countOf(unit)
  const artwork = artworkOf(unit, portrait)
  replaceArtwork(artHost, count, artwork)
  button.append(artHost, name)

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
  const artHost = entry.button.querySelector('.army-slot-art')
  if (!artHost) return

  const count = artHost.querySelector('.army-slot-count')
  const artKey = artKeyOf(unit)
  if (entry.artKey !== artKey) {
    entry.artKey = artKey
    const artwork = artworkOf(unit, portrait)
    replaceArtwork(artHost, count, artwork)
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
