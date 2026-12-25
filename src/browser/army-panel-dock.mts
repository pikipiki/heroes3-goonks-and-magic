import { createUIElement, createUIField } from './ui/material-components.mjs'
import { createPopupMenu, type PopupMenu } from './ui/menu.mjs'
import { bindPress } from './mobile-press.mjs'
import { statusText, type ArmyTexts } from './army-panel-texts.mjs'
import type { ArmyUnit } from './army-slot.mjs'

export interface ArmySelection {
  readonly army: number
  readonly slot: number
  readonly unit: ArmyUnit
}

export type TroopAction = (army: number, slot: number) => void

export interface ArmyDockOptions {
  readonly texts: ArmyTexts
  readonly readOnly: boolean
  readonly onManage?: TroopAction | undefined
  readonly onInfo?: TroopAction | undefined
  readonly selected: () => ArmySelection | null
  readonly isPending: () => boolean
}

export interface ArmyDock {
  readonly element: HTMLElement
  readonly status: HTMLElement
  readonly split: HTMLInputElement
  readonly amount: HTMLInputElement
  readonly follow: (selection: ArmySelection | null) => void
  readonly startMove: () => void
}

interface OverflowMenu {
  readonly button: HTMLButtonElement
  readonly menu: PopupMenu
}

function createStatus({ texts, readOnly }: ArmyDockOptions): HTMLElement {
  const status = document.createElement('p')
  status.className = 'army-selection'
  status.setAttribute('role', 'status')
  status.textContent = statusText(texts, readOnly)

  return status
}

function createSplitToggle({ texts }: ArmyDockOptions) {
  const label = document.createElement('label')
  label.className = 'army-split-toggle'
  const { element, input } = createUIField({ type: 'checkbox', disabled: true })
  input.id = 'army-split'
  input.type = 'checkbox'
  input.disabled = true
  label.append(element, texts.split)

  return { label, split: input }
}

function createAmountField({ texts }: ArmyDockOptions) {
  const { element, input } = createUIField({
    type: 'number',
    disabled: true,
    value: 1,
    min: 1,
  })
  input.type = 'number'
  input.min = '1'
  input.step = '1'
  input.value = '1'
  input.disabled = true
  input.enterKeyHint = 'done'
  input.setAttribute('aria-label', texts.amount)
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return

    event.preventDefault()
    input.blur()
  })

  return { element, amount: input }
}

function createTroopActions(options: ArmyDockOptions): HTMLButtonElement[] {
  const { texts, readOnly, onManage, onInfo } = options

  const createAction = (label: string, run: TroopAction) => {
    const button = createUIElement('button')
    button.type = 'button'
    button.textContent = label
    button.disabled = true
    bindPress(button, () => {
      const selection = options.selected()
      if (selection && !options.isPending()) run(selection.army, selection.slot)
    })

    return button
  }

  const actions: HTMLButtonElement[] = []
  if (!readOnly && onManage) actions.push(createAction(texts.manage, onManage))

  if (onInfo) actions.push(createAction(texts.details, onInfo))

  return actions
}

function createOverflow(
  tools: HTMLElement,
  actions: readonly HTMLButtonElement[],
  texts: ArmyTexts,
): OverflowMenu {
  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'ui-overflow-trigger'
  button.textContent = texts.more
  button.disabled = true
  tools.append(button)
  const menu = createPopupMenu({
    anchor: button,
    container: tools,
    placement: 'top-end',
    label: () => texts.troopActions,
  })
  menu.list.append(...[...actions].reverse())

  return { button, menu }
}

export function createArmyDock(options: ArmyDockOptions): ArmyDock {
  const { texts, readOnly } = options
  const element = document.createElement('footer')
  element.id = 'army-options'
  element.className = 'army-dock'
  const status = createStatus(options)
  const tools = document.createElement('div')
  tools.className = 'army-transfer-tools'
  const { label, split } = createSplitToggle(options)
  const { element: amountElement, amount } = createAmountField(options)
  const actions = createTroopActions(options)
  if (!readOnly) tools.append(label, amountElement)

  const overflow = actions.length
    ? createOverflow(tools, actions, texts)
    : undefined
  element.append(status, tools)
  split.addEventListener('change', () => {
    const selection = options.selected()
    amount.disabled = !split.checked || !selection || selection.unit.count < 2
  })

  return {
    element,
    status,
    split,
    amount,
    follow(selection) {
      const count = selection ? selection.unit.count : 0
      split.disabled = count < 2
      if (split.disabled) split.checked = false

      amount.disabled = !split.checked
      amount.max = String(selection ? count - 1 : 1)
      amount.value = String(Math.max(1, Math.floor(count / 2)))
      for (const action of actions) action.disabled = !selection

      if (overflow) {
        overflow.button.disabled = !selection
        if (overflow.button.disabled) overflow.menu.close(false)
      }

      status.textContent = statusText(texts, readOnly, selection?.unit)
    },
    startMove() {
      split.disabled = true
      amount.disabled = true
      for (const action of actions) action.disabled = true

      status.textContent = texts.moving
    },
  }
}
