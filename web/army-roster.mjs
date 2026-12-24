import { createUIElement } from './ui/material-components.mjs'
import { createActionTile } from './ui/action-tile.mjs'
import { bulkTransferSummary } from './army-transfer.mjs'
import { bindPress } from './mobile-press.mjs'
import { createArmySlot } from './army-slot.mjs'
const otherArmy = (armies, army) =>
  armies.find((candidate) => candidate.id !== army.id)
const cannotReceive = (source, army) =>
  !source || bulkTransferSummary(source, army).count === 0
function createTransferButton({ armies, texts }, army, transferFrom) {
  const source = otherArmy(armies, army)
  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'army-transfer-all'
  button.textContent = source ? texts.allTo + army.name : texts.transferToHero
  button.disabled = cannotReceive(source, army)
  button.title = texts.transferHelp
  button.setAttribute(
    'aria-label',
    source
      ? `${texts.transferAll}${source.name} → ${army.name}`
      : texts.noVisitor,
  )
  bindPress(button, () => {
    if (source) transferFrom(button, source)
  })
  return button
}
function createUpgradeTile({ texts, withVisitor }, army, upgrade) {
  const { root, button } = createActionTile({
    className: 'army-upgrade-all',
    cellClassName: 'army-upgrade-cell',
    captionClassName: 'army-slot-name',
    iconSrc: './web/h3-theme/troops.svg',
    label: texts.upgradeAll,
    disabled: !army.slots?.some(Boolean),
    withCell: withVisitor,
  })
  bindPress(button, () => upgrade(army.id))
  return root
}
export function appendArmyRoster(rosters, army, entries, options) {
  const { texts, portrait, withVisitor, transfer, upgrade, press } = options
  const section = document.createElement('section')
  section.className = 'army-roster'
  section.setAttribute('aria-label', army.name)
  const heading = document.createElement('h3')
  heading.textContent = army.name
  const grid = document.createElement('div')
  grid.className = 'army-grid'
  section.append(heading, grid)
  rosters.append(section)
  if (transfer && withVisitor)
    section.append(
      createTransferButton(options, army, (button, source) =>
        transfer(button, source, army),
      ),
    )
  for (let slot = 0; slot < 7; slot++) {
    const entry = createArmySlot(army, slot, texts, portrait)
    grid.append(entry.button)
    entries.push(entry)
    bindPress(entry.button, () => press(army.id, slot))
  }
  if (upgrade)
    (withVisitor ? grid : section).append(
      createUpgradeTile(options, army, upgrade),
    )
  return section
}
export function appendMissingVisitor(rosters, texts) {
  const absent = document.createElement('section')
  absent.className = 'army-roster army-absent'
  const title = document.createElement('h3')
  title.textContent = texts.visitor
  const note = document.createElement('p')
  note.textContent = texts.visitorHelp
  absent.append(title, note)
  rosters.append(absent)
}
export function refreshRosterActions(section, army, armies) {
  const source = otherArmy(armies, army)
  const transfer = section.querySelector('.army-transfer-all')
  if (transfer) {
    transfer.disabled = cannotReceive(source, army)
    transfer.removeAttribute('aria-busy')
  }
  const upgrade = section.querySelector('.army-upgrade-all')
  if (upgrade) upgrade.disabled = !army.slots?.some(Boolean)
}
