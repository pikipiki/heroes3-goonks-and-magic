import type { ArmyDock } from './army-panel-dock.mjs'
import type {
  Army,
  ArmyMove,
  ArmySession,
  ArmyText,
  ArmyUnit,
} from './army-panel-text.mjs'
import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'

export interface ArmyPanelOptions {
  readonly body: Element
  readonly armies?: readonly Army[]
  readonly portrait?: (unit: ArmyUnit) => string
  readonly onMove?: (move: ArmyMove) => void
  readonly onTransferAll?: ((source: number, target: number) => void) | null
  readonly onInfo?: ((army: number, slot: number) => void) | null
  readonly onManage?: ((army: number, slot: number) => void) | null
  readonly onUpgradeAll?: ((army: number) => void) | null
  readonly showVisitorPlaceholder?: boolean
  readonly readOnly?: boolean
  readonly onMessage?: (message: string) => void
}

interface ArmySlotEntry {
  readonly button: HTMLButtonElement
  readonly army: number
  readonly slot: number
  artKey: string
  unitKey: string
}

export interface PanelContext {
  readonly options: ArmyPanelOptions
  readonly portrait: (unit: ArmyUnit) => string
  readonly readOnly: boolean
  readonly showVisitorPlaceholder: boolean
  readonly text: ArmyText
  readonly session: ArmySession
  readonly dock: ArmyDock
  readonly panel: HTMLElement
  readonly rosters: HTMLElement
  readonly entries: ArmySlotEntry[]
}

const emptyArt = '<span class="army-empty" aria-hidden="true">＋</span>'

const artKeyOf = (unit: ArmyUnit | null) =>
  unit ? `${unit.id ?? ''}|${unit.name}` : ''

export const unitKeyOf = (unit: ArmyUnit | null) =>
  unit ? `${artKeyOf(unit)}|${unit.count}` : ''

export function createText(tag: 'h3' | 'p' | 'span' | 'strong', text: string) {
  const element = document.createElement(tag)
  element.textContent = text
  return element
}

export function selectUnit(
  { dock, entries, session }: PanelContext,
  record: ArmySession['selection'],
) {
  session.selection = record
  dock.show(record)
  for (const entry of entries) {
    const active =
      !!record && entry.army === record.army && entry.slot === record.slot
    entry.button.classList.toggle('selected', active)
    entry.button.setAttribute('aria-pressed', String(active))
  }
}

function splitRefusal(
  { dock, text }: PanelContext,
  target: ArmyUnit | null,
  available: number,
) {
  if (!dock.split.checked) return null
  if (target) return text.splitNeedsEmpty
  const amount = Number(dock.amount.value)
  const valid = Number.isInteger(amount) && amount >= 1 && amount < available
  return valid ? null : text.splitAmount(available - 1)
}

function pressSlot(context: PanelContext, army: number, slot: number) {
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

export function createSlot(context: PanelContext, army: Army, slot: number) {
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

export function refreshSlot(
  { portrait, text }: PanelContext,
  army: Army,
  entry: ArmySlotEntry,
) {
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
