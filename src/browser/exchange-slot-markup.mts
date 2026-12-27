import { adviceTriggerSource } from './creature-advice-dialog.mjs'
import { adviseCreatureExchange } from './creature-exchange-advisor.mjs'
import {
  heroAt,
  isTroop,
  selectedLimit,
  showsTroops,
} from './exchange-data.mjs'
import { armySlotSource } from './hero-army-slot-source.mjs'
import { equipmentSlotNames } from './hero-artifact-markup.mjs'
import { createButtonSource } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { MessageKey } from '../i18n/messages.js'
import type { ExchangeItem } from './exchange-data.mjs'
import type {
  DrawnExchange,
  ExchangeScreen,
  SlotState,
} from './exchange-inventory-source.types.mjs'

export type {
  DrawnExchange,
  ExchangeScreen,
} from './exchange-inventory-source.types.mjs'

const ARTIFACT_EDGE = 64

export function labelOf(
  screen: Pick<ExchangeScreen, 'french'>,
  messageKey: MessageKey,
): string {
  return readMessage(messageKey, screen.french ? 'fr' : 'en')
}

export const translate = (
  { french }: Pick<ExchangeScreen, 'french'>,
  frenchText: string,
  englishText: string,
): string => (french ? frenchText : englishText)

export const slotName = (
  screen: ExchangeScreen,
  { backpack, slot }: ExchangeItem,
): string =>
  backpack
    ? labelOf(screen, 'exchange.backpack')
    : equipmentSlotNames[slot] || labelOf(screen, 'exchange.equipment')

function emptyLabel(screen: ExchangeScreen, item: ExchangeItem) {
  if (showsTroops(screen.session)) return labelOf(screen, 'exchange.emptySlot')

  return item.backpack
    ? labelOf(screen, 'exchange.depositBackpack')
    : slotName(screen, item)
}

function readSlot(
  screen: DrawnExchange,
  slot: ExchangeItem,
  side: number,
): SlotState {
  const { choice, session } = screen
  const { item, target } = choice
  const { joining, pending, source } = session
  const blockedSelfSwap =
    joining && source?.side === 1 && side === 1 && !!slot.name
  const compatible = !blockedSelfSwap && selectedLimit(session, side, slot) > 0
  const unreachable = !!item && source?.side !== side && !compatible
  const foreign = showsTroops(session) && !item && !heroAt(session, side).owned

  return {
    side,
    compatible,
    current: item === slot || target === slot,
    disabled:
      !!pending || unreachable || (!slot.name && !compatible) || foreign,
    label: slot.name || emptyLabel(screen, slot),
  }
}

function inventorySlot(
  screen: DrawnExchange,
  slot: ExchangeItem,
  state: SlotState,
  label: string,
): HTMLButtonElement {
  const button = createButtonSource(state.disabled)
  button.type = 'button'
  button.className = 'exchange-slot'
  button.classList.toggle('can-receive', state.compatible)
  button.dataset['exchangeSlot'] = `${state.side}:${slot.slot}`
  button.setAttribute('aria-pressed', String(state.current))
  button.setAttribute(
    'aria-label',
    `${heroAt(screen.session, state.side).name ?? ''}, ${label}`,
  )

  return button
}

function joinedNode(
  screen: DrawnExchange,
  slot: ExchangeItem,
  state: SlotState,
): HTMLButtonElement {
  const { lastJoiningName, pending } = screen.session
  const label = lastJoiningName
    ? labelOf(screen, 'exchange.joiningDone').replace(
        '{name}',
        () => lastJoiningName,
      )
    : labelOf(screen, 'exchange.joiningDoneEmpty')
  const button = inventorySlot(screen, slot, state, label)
  button.disabled = Boolean(pending)
  button.classList.add(
    'hero-army-slot',
    'exchange-joining-card',
    'exchange-joining-done',
  )
  button.classList.toggle('can-target', state.compatible)
  const contents = document.createElement('div')
  contents.className = 'exchange-joining-done-body'
  const icon = document.createElement('span')
  icon.className = 'exchange-joining-done-icon'
  icon.setAttribute('aria-hidden', 'true')
  icon.textContent = '✓'
  const detail = document.createElement('div')
  detail.className = 'exchange-joining-done-text'
  const heading = document.createElement('strong')
  heading.textContent = label
  const help = document.createElement('small')
  help.textContent = labelOf(screen, 'exchange.joiningDoneHelp')
  detail.append(heading, help)
  contents.append(icon, detail)
  button.append(contents)

  return button
}

function troopNode(
  screen: DrawnExchange,
  slot: ExchangeItem,
  state: SlotState,
): HTMLElement {
  const { french, portrait, session } = screen
  const { compatible, current, disabled, label, side } = state
  const joining = session.joining && side === 0
  const slotMarker = `${side}:${slot.slot}`
  const hero = heroAt(session, side)
  const count = slot.name ? `, ${slot.count}` : ''
  const ariaLabel = `${hero.name ?? ''}, ${label}${count}`
  const extraClass = `exchange-slot${compatible ? ' can-receive' : ''}${joining ? ' exchange-joining-card' : ''}`
  const namedUnit = slot.name ? { ...slot, name: slot.name } : null
  const card = armySlotSource(slot.slot, namedUnit, {
    selected: current,
    target: compatible,
    disabled,
    extraClass,
    slotMarker,
    ariaLabel,
    portrait,
    french,
  })
  if (side !== 0 || !isTroop(slot)) {
    return card
  }

  const advice = adviseCreatureExchange(
    slot,
    heroAt(session, 1).roster,
    french ? 'fr' : 'en',
  )
  if (!advice) {
    return card
  }

  const cell = document.createElement('div')
  cell.className = 'exchange-slot-cell'
  cell.append(card, adviceTriggerSource({ unit: slot, advice }, slotMarker))

  return cell
}

function artifactPicture(slot: ExchangeItem): HTMLElement {
  if (slot.name) {
    const canvas = document.createElement('canvas')
    canvas.width = ARTIFACT_EDGE
    canvas.height = ARTIFACT_EDGE
    canvas.dataset['artifactIcon'] = String(slot.icon)
    canvas.setAttribute('aria-hidden', 'true')

    return canvas
  }

  const empty = document.createElement('span')
  empty.setAttribute('aria-hidden', 'true')
  empty.textContent = '＋'

  return empty
}

function artifactNode(
  screen: DrawnExchange,
  slot: ExchangeItem,
  state: SlotState,
): HTMLButtonElement {
  const worn = !slot.backpack && Boolean(slot.name)
  const button = inventorySlot(screen, slot, state, state.label)
  const detail = document.createElement('span')
  detail.className = worn ? 'ui-visually-hidden' : ''
  const heading = document.createElement('strong')
  heading.textContent = state.label
  detail.append(heading)
  if (worn) {
    const secondary = document.createElement('small')
    secondary.textContent = slotName(screen, slot)
    detail.append(secondary)
  }

  button.append(artifactPicture(slot), detail)

  return button
}

export function slotNode(
  screen: DrawnExchange,
  slot: ExchangeItem,
  side: number,
): HTMLElement {
  const { session } = screen
  const state = readSlot(screen, slot, side)
  if (!showsTroops(session)) {
    return artifactNode(screen, slot, state)
  }

  const joined = session.joining && side === 0

  return joined && !slot.name
    ? joinedNode(screen, slot, state)
    : troopNode(screen, slot, state)
}
