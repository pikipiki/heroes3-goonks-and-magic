import { createUIElement } from './ui/material-components.mjs'
import { createActionTile } from './ui/action-tile.mjs'
import { bulkTransferSummary } from './army-transfer.mjs'
import { bindPress } from './mobile-press.mjs'
import type { ArmyTexts } from './army-panel-texts.mjs'
import {
  createArmySlot,
  type Army,
  type ArmySlot,
  type TroopPortrait,
} from './army-slot.mjs'

export interface ArmyRosterOptions {
  readonly armies: readonly Army[]
  readonly texts: ArmyTexts
  readonly portrait: TroopPortrait
  readonly withVisitor: boolean
  readonly transfer?:
    | ((button: HTMLButtonElement, source: Army, destination: Army) => void)
    | undefined
  readonly upgrade?: ((army: number) => void) | undefined
  readonly press: (army: number, slot: number) => void
}

const otherArmy = (armies: readonly Army[], army: Army) =>
  armies.find((candidate) => candidate.id !== army.id)

const cannotReceive = (source: Army | undefined, army: Army) =>
  !source || bulkTransferSummary(source, army).count === 0

function createTransferButton(
  { armies, texts }: ArmyRosterOptions,
  army: Army,
  transferFrom: (button: HTMLButtonElement, source: Army) => void,
): HTMLButtonElement {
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

function createUpgradeTile(
  { texts, withVisitor }: ArmyRosterOptions,
  army: Army,
  upgrade: (army: number) => void,
): HTMLElement {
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

export function appendArmyRoster(
  rosters: HTMLElement,
  army: Army,
  entries: ArmySlot[],
  options: ArmyRosterOptions,
): HTMLElement {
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

export function appendMissingVisitor(
  rosters: HTMLElement,
  texts: ArmyTexts,
): void {
  const absent = document.createElement('section')
  absent.className = 'army-roster army-absent'
  const title = document.createElement('h3')
  title.textContent = texts.visitor
  const note = document.createElement('p')
  note.textContent = texts.visitorHelp
  absent.append(title, note)
  rosters.append(absent)
}

export function refreshRosterActions(
  section: HTMLElement,
  army: Army,
  armies: readonly Army[],
): void {
  const source = otherArmy(armies, army)
  const transfer =
    section.querySelector<HTMLButtonElement>('.army-transfer-all')
  if (transfer) {
    transfer.disabled = cannotReceive(source, army)
    transfer.removeAttribute('aria-busy')
  }

  const upgrade = section.querySelector<HTMLButtonElement>('.army-upgrade-all')
  if (upgrade) upgrade.disabled = !army.slots?.some(Boolean)
}
