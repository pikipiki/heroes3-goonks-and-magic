import { createUIElement, renderMarkup } from './ui/material-components.mjs'
const emptyArt = '<span class="army-empty" aria-hidden="true">＋</span>'
const artKeyOf = (unit) => (unit ? `${unit.id ?? ''}|${unit.name}` : '')
export const unitKeyOf = (unit) =>
  unit ? `${artKeyOf(unit)}|${unit.count}` : ''
const countOf = (unit) => (unit ? String(unit.count) : '')
function describeSlot(button, army, slot, texts) {
  const unit = army.slots?.[slot]
  const content = unit
    ? `${unit.name}, ${unit.count} ${texts.creatures}`
    : texts.emptySlot
  button.setAttribute(
    'aria-label',
    `${army.name}, ${texts.slot} ${slot + 1} : ${content}`,
  )
}
export function createArmySlot(army, slot, texts, portrait) {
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
function refreshArt(entry, unit, portrait) {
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
export function refreshArmySlot(entry, army, texts, portrait) {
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
