import { createArmyDock } from './army-panel-dock.mjs'
import { armyTexts } from './army-panel-texts.mjs'
import {
  appendArmyRoster,
  appendMissingVisitor,
  refreshRosterActions,
} from './army-roster.mjs'
import { refreshArmySlot, unitKeyOf } from './army-slot.mjs'
import { required } from './required-value.mjs'
function select(session, selection) {
  session.selection = selection
  session.dock.follow(selection)
  for (const { button, army, slot } of session.entries) {
    const active =
      !!selection && army === selection.army && slot === selection.slot
    button.classList.toggle('selected', active)
    button.setAttribute('aria-pressed', String(active))
  }
}
function refusedSplit({ texts, dock }, occupied, separated, count) {
  if (!dock.split.checked) return null
  if (occupied) return texts.chooseEmpty
  return !Number.isInteger(separated) || separated < 1 || separated >= count
    ? texts.chooseAmount(count - 1)
    : null
}
function pressSlot(session, handlers, army, slot) {
  if (session.pending) return
  const { selection, dock } = session
  const unit =
    session.armies.find((candidate) => candidate.id === army)?.slots?.[slot] ||
    null
  if (!selection || handlers.readOnly) {
    if (unit) select(session, { army, slot, unit })
    return
  }
  if (selection.army === army && selection.slot === slot) {
    if (handlers.onInfo) handlers.onInfo(army, slot)
    else select(session, null)
    return
  }
  const amount = dock.split.checked ? Number(dock.amount.value) : 0
  const refusal = refusedSplit(session, !!unit, amount, selection.unit.count)
  if (refusal !== null) {
    handlers.onMessage(refusal)
    return
  }
  session.pending = true
  dock.startMove()
  handlers.onMove({
    fromArmy: selection.army,
    fromSlot: selection.slot,
    toArmy: army,
    toSlot: slot,
    amount,
  })
}
function startTransfer(session, button) {
  const { panel, dock, texts } = session
  session.pending = true
  button.setAttribute('aria-busy', 'true')
  for (const control of panel.querySelectorAll('button,input'))
    control.disabled = true
  dock.status.textContent = texts.transferring
}
function unlockControls(session) {
  session.pending = false
  for (const { button } of session.entries) button.disabled = false
  for (const transfer of session.rosters.querySelectorAll('.army-transfer-all'))
    transfer.removeAttribute('aria-busy')
}
const sameArmies = (next, current) =>
  next.length === current.length &&
  next.every((army, index) => army.id === current[index]?.id)
function refresh(session, { readOnly, portrait }, armies) {
  const { entries, texts } = session
  const chosen = session.pending || readOnly ? null : session.selection
  session.armies = armies
  unlockControls(session)
  for (const army of armies) {
    const section = required(session.sections.get(army.id), 'army roster')
    refreshRosterActions(section, army, armies)
    for (const entry of entries)
      if (entry.army === army.id) refreshArmySlot(entry, army, texts, portrait)
  }
  const unchanged =
    chosen &&
    entries.some(
      ({ army, slot, unitKey }) =>
        army === chosen.army &&
        slot === chosen.slot &&
        unitKey === unitKeyOf(chosen.unit),
    )
  if (!unchanged) select(session, null)
}
function openSession({ onManage, onInfo }, armies, readOnly) {
  const texts = armyTexts()
  const panel = document.createElement('div')
  panel.className = 'army-panel'
  const rosters = document.createElement('div')
  rosters.className = 'army-rosters'
  const dock = createArmyDock({
    texts,
    readOnly,
    onManage,
    onInfo,
    selected: () => session.selection,
    isPending: () => session.pending,
  })
  const session = {
    texts,
    panel,
    rosters,
    dock,
    entries: [],
    sections: new Map(),
    armies,
    selection: null,
    pending: false,
  }
  return session
}
function appendRosters(session, handlers, withVisitor) {
  const { armies, texts, rosters, entries, sections } = session
  const { readOnly, portrait, onTransferAll, onUpgradeAll } = handlers
  const options = {
    armies,
    texts,
    portrait,
    withVisitor,
    transfer:
      readOnly || !onTransferAll
        ? undefined
        : (button, source, destination) => {
            if (session.pending) return
            startTransfer(session, button)
            onTransferAll(source.id, destination.id)
          },
    upgrade:
      readOnly || !onUpgradeAll
        ? undefined
        : (army) => {
            if (!session.pending) onUpgradeAll(army)
          },
    press: (army, slot) => pressSlot(session, handlers, army, slot),
  }
  for (const army of armies)
    sections.set(army.id, appendArmyRoster(rosters, army, entries, options))
  if (withVisitor && armies.length < 2) appendMissingVisitor(rosters, texts)
}
export function renderArmyPanel(options) {
  const {
    body,
    armies = [],
    portrait = () => null,
    showVisitorPlaceholder = false,
    readOnly = false,
    onMessage = () => {},
  } = options
  const handlers = { ...options, portrait, readOnly, onMessage }
  const session = openSession(options, armies, readOnly)
  const { panel, rosters, dock } = session
  panel.dataset['armyCount'] = String(
    showVisitorPlaceholder ? Math.max(2, armies.length) : armies.length,
  )
  panel.append(rosters, dock.element)
  body.replaceChildren(panel)
  appendRosters(session, handlers, showVisitorPlaceholder)
  return Object.assign(panel, {
    refreshArmies(nextArmies = []) {
      if (!sameArmies(nextArmies, session.armies)) return false
      refresh(session, handlers, nextArmies)
      return true
    },
  })
}
