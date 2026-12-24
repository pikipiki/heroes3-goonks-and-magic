import { createArmyDock } from './army-panel-dock.mjs'
import {
  createSlot,
  createText,
  refreshSlot,
  selectUnit,
  unitKeyOf,
} from './army-panel-slots.mjs'
import type { ArmyPanelOptions, PanelContext } from './army-panel-slots.mjs'
import { armyText } from './army-panel-text.mjs'
import type { Army, ArmySession, ArmyText } from './army-panel-text.mjs'
import { bulkTransferSummary } from './army-transfer.mjs'
import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { createActionTile } from './ui/action-tile.mjs'
import { createUIElement } from './ui/material-components.mjs'

const slotCount = 7
const slotNumbers = Array.from({ length: slotCount }, (_slot, index) => index)

const otherArmy = (armies: readonly Army[], army: Army) =>
  armies.find((other) => other.id !== army.id)

function createTransfer(
  { dock, panel, session, text }: PanelContext,
  source: Army | undefined,
  destination: Army,
  onTransferAll: (source: number, target: number) => void,
) {
  const transfer = createUIElement('button')
  transfer.type = 'button'
  transfer.className = 'army-transfer-all'
  transfer.textContent = source
    ? text.allTo + destination.name
    : text.transferToHero
  transfer.disabled =
    !source || bulkTransferSummary(source, destination).count === 0
  transfer.title = text.transferHelp
  transfer.setAttribute(
    'aria-label',
    source
      ? `${text.transferAll}${source.name} → ${destination.name}`
      : text.noVisitor,
  )
  bindPress(transfer, () => {
    if (session.pending || !source) return
    session.pending = true
    transfer.setAttribute('aria-busy', 'true')
    for (const control of panel.querySelectorAll<
      HTMLButtonElement | HTMLInputElement
    >('button,input'))
      control.disabled = true
    dock.status.textContent = text.transferring
    onTransferAll(source.id, destination.id)
  })
  return transfer
}

function createUpgrade(
  { session, showVisitorPlaceholder, text }: PanelContext,
  army: Army,
  onUpgradeAll: (army: number) => void,
) {
  const tile = createActionTile({
    className: 'army-upgrade-all',
    cellClassName: 'army-upgrade-cell',
    captionClassName: 'army-slot-name',
    iconSrc: './web/h3-theme/troops.svg',
    label: text.upgradeAll,
    disabled: !army.slots?.some(Boolean),
    withCell: showVisitorPlaceholder,
  })
  bindPress(tile.button, () => {
    if (!session.pending) onUpgradeAll(army.id)
  })
  return tile.root
}

function createRoster(context: PanelContext, army: Army) {
  const { options, readOnly, rosters, session, showVisitorPlaceholder } =
    context
  const { onTransferAll, onUpgradeAll } = options
  const section = document.createElement('section')
  section.className = 'army-roster'
  section.setAttribute('aria-label', army.name)
  const grid = document.createElement('div')
  grid.className = 'army-grid'
  section.append(createText('h3', army.name), grid)
  rosters.append(section)
  if (!readOnly && onTransferAll && showVisitorPlaceholder) {
    const source = otherArmy(session.armies, army)
    section.append(createTransfer(context, source, army, onTransferAll))
  }
  for (const slot of slotNumbers) grid.append(createSlot(context, army, slot))
  if (!readOnly && onUpgradeAll)
    (showVisitorPlaceholder ? grid : section).append(
      createUpgrade(context, army, onUpgradeAll),
    )
  return section
}

function createAbsentRoster(text: ArmyText) {
  const absent = document.createElement('section')
  absent.className = 'army-roster army-absent'
  absent.append(
    createText('h3', text.visitingHero),
    createText('p', text.visitorHelp),
  )
  return absent
}

function refreshRoster(context: PanelContext, army: Army, section: Element) {
  const { entries, session } = context
  const transfer =
    section.querySelector<HTMLButtonElement>('.army-transfer-all')
  if (transfer) {
    const source = otherArmy(session.armies, army)
    transfer.disabled = !source || bulkTransferSummary(source, army).count === 0
    transfer.removeAttribute('aria-busy')
  }
  const upgrade = section.querySelector<HTMLButtonElement>('.army-upgrade-all')
  if (upgrade) upgrade.disabled = !army.slots?.some(Boolean)
  for (const entry of entries)
    if (entry.army === army.id) refreshSlot(context, army, entry)
}

export function renderArmyPanel(options: ArmyPanelOptions) {
  const {
    armies = [],
    portrait = () => '',
    readOnly = false,
    showVisitorPlaceholder = false,
  } = options
  const text = armyText()
  const countOf = ({ length }: readonly Army[]) =>
    String(showVisitorPlaceholder ? Math.max(2, length) : length)
  const panel = document.createElement('div')
  panel.className = 'army-panel'
  panel.dataset['armyCount'] = countOf(armies)
  const rosters = document.createElement('div')
  rosters.className = 'army-rosters'
  const session: ArmySession = { armies, selection: null, pending: false }
  const { onInfo, onManage } = options
  const dock = createArmyDock({ text, session, readOnly, onInfo, onManage })
  panel.append(rosters, dock.element)
  options.body.replaceChildren(panel)
  const context: PanelContext = {
    options,
    portrait,
    readOnly,
    showVisitorPlaceholder,
    text,
    session,
    dock,
    panel,
    rosters,
    entries: [],
  }
  const sections = new Map(
    armies.map((army) => [army.id, createRoster(context, army)]),
  )
  if (showVisitorPlaceholder && armies.length < 2)
    rosters.append(createAbsentRoster(text))

  function unlockControls() {
    session.pending = false
    for (const { button } of context.entries) button.disabled = false
    for (const transfer of rosters.querySelectorAll('.army-transfer-all'))
      transfer.removeAttribute('aria-busy')
  }

  function refreshArmies(nextArmies: readonly Army[] = []) {
    if (
      panel.dataset['armyCount'] !== countOf(nextArmies) ||
      nextArmies.length !== session.armies.length ||
      nextArmies.some((army, index) => army.id !== session.armies[index]?.id)
    )
      return false
    const chosen = session.pending || readOnly ? null : session.selection
    session.armies = nextArmies
    unlockControls()
    for (const army of nextArmies)
      refreshRoster(
        context,
        army,
        required(sections.get(army.id), 'army roster'),
      )
    const kept = context.entries.some(
      (entry) =>
        entry.army === chosen?.army &&
        entry.slot === chosen.slot &&
        entry.unitKey === unitKeyOf(chosen.unit),
    )
    if (!kept) selectUnit(context, null)
    return true
  }

  return Object.assign(panel, { refreshArmies })
}
