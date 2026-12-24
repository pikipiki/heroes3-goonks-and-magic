import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'
const emptyArt = '<span class="army-empty" aria-hidden="true">＋</span>'
const artKeyOf = (unit) => (unit ? `${unit.id ?? ''}|${unit.name}` : '')
export const unitKeyOf = (unit) =>
  unit ? `${artKeyOf(unit)}|${unit.count}` : ''
export function createText(tag, text) {
  const element = document.createElement(tag)
  element.textContent = text
  return element
}
export function selectUnit({ dock, entries, session }, record) {
  session.selection = record
  dock.show(record)
  for (const entry of entries) {
    const active =
      !!record && entry.army === record.army && entry.slot === record.slot
    entry.button.classList.toggle('selected', active)
    entry.button.setAttribute('aria-pressed', String(active))
  }
}
function splitRefusal({ dock, text }, target, available) {
  if (!dock.split.checked) return null
  if (target) return text.splitNeedsEmpty
  const amount = Number(dock.amount.value)
  const valid = Number.isInteger(amount) && amount >= 1 && amount < available
  return valid ? null : text.splitAmount(available - 1)
}
function pressSlot(context, army, slot) {
  const { dock, options, readOnly, session, text } = context
  if (session.pending) return
  const unit =
    session.armies.find((entry) => entry.id === army)?.slots?.[slot] || null
  const { selection } = session
  if (!selection || readOnly) {
    if (unit) selectUnit(context, { army, slot, unit })
    return
  }
  if (selection.army === army && selection.slot === slot) {
    if (options.onInfo) options.onInfo(army, slot)
    else selectUnit(context, null)
    return
  }
  const refusal = splitRefusal(context, unit, selection.unit.count)
  if (refusal !== null) {
    options.onMessage?.(refusal)
    return
  }
  const amount = dock.split.checked ? Number(dock.amount.value) : 0
  session.pending = true
  dock.lock(text.moving)
  required(
    options.onMove,
    'move handler',
  )({
    fromArmy: selection.army,
    fromSlot: selection.slot,
    toArmy: army,
    toSlot: slot,
    amount,
  })
}
export function createSlot(context, army, slot) {
  const { portrait, text } = context
  const unit = army.slots?.[slot] || null
  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'army-troop'
  button.dataset['army'] = String(army.id)
  button.dataset['slot'] = String(slot)
  button.toggleAttribute('data-empty', !unit)
  button.setAttribute('aria-pressed', 'false')
  button.setAttribute('aria-label', text.slotLabel(army.name, slot, unit))
  const art = document.createElement('span')
  art.className = 'army-slot-art'
  renderMarkup(art, unit ? portrait(unit) : emptyArt)
  const name = createText('span', unit ? unit.name : text.free)
  name.className = 'army-slot-name'
  const count = createText('strong', unit ? String(unit.count) : '')
  count.className = 'army-slot-count'
  art.append(count)
  button.append(art, name)
  context.entries.push({
    button,
    army: army.id,
    slot,
    artKey: artKeyOf(unit),
    unitKey: unitKeyOf(unit),
  })
  bindPress(button, () => pressSlot(context, army.id, slot))
  return button
}
export function refreshSlot({ portrait, text }, army, entry) {
  const unit = army.slots?.[entry.slot] || null
  const unitKey = unitKeyOf(unit)
  if (entry.unitKey === unitKey) return
  entry.unitKey = unitKey
  const { button } = entry
  button.toggleAttribute('data-empty', !unit)
  button.setAttribute('aria-label', text.slotLabel(army.name, entry.slot, unit))
  const art = button.querySelector('.army-slot-art')
  const name = button.querySelector('.army-slot-name')
  const count = art?.querySelector('.army-slot-count')
  const artKey = artKeyOf(unit)
  if (art && entry.artKey !== artKey) {
    entry.artKey = artKey
    renderMarkup(art, unit ? portrait(unit) : emptyArt)
    if (count) art.append(count)
  }
  if (count) count.textContent = unit ? String(unit.count) : ''
  if (name) name.textContent = unit ? unit.name : text.free
}
