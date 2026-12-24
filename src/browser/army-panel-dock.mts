import type {
  ArmySelection,
  ArmySession,
  ArmyText,
} from './army-panel-text.mjs'
import { bindPress } from './mobile-press.mjs'
import { createUIElement, createUIField } from './ui/material-components.mjs'
import { createPopupMenu } from './ui/menu.mjs'

type SlotAction = ((army: number, slot: number) => void) | null | undefined

interface ArmyDockOptions {
  readonly text: ArmyText
  readonly session: ArmySession
  readonly readOnly: boolean
  readonly onInfo: SlotAction
  readonly onManage: SlotAction
}

export interface ArmyDock {
  readonly element: HTMLElement
  readonly status: HTMLElement
  readonly split: HTMLInputElement
  readonly amount: HTMLInputElement
  readonly show: (record: ArmySelection | null) => void
  readonly lock: (message: string) => void
}

function createSplitField(text: ArmyText) {
  const label = document.createElement('label')
  label.className = 'army-split-toggle'
  const field = createUIField({ type: 'checkbox', disabled: true })
  const split = field.input
  split.id = 'army-split'
  split.type = 'checkbox'
  split.disabled = true
  label.append(field.element, text.split)
  return { label, split }
}

function createAmountField(text: ArmyText) {
  const field = createUIField({
    type: 'number',
    disabled: true,
    value: 1,
    min: 1,
  })
  const amount = field.input
  amount.type = 'number'
  amount.min = '1'
  amount.step = '1'
  amount.value = '1'
  amount.disabled = true
  amount.enterKeyHint = 'done'
  amount.setAttribute('aria-label', text.splitCount)
  amount.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    amount.blur()
  })
  return field
}

function createMoreMenu(
  tools: HTMLElement,
  actions: readonly HTMLButtonElement[],
  text: ArmyText,
) {
  if (!actions.length) return null
  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'ui-overflow-trigger'
  button.textContent = text.more
  button.disabled = true
  tools.append(button)
  const menu = createPopupMenu({
    anchor: button,
    container: tools,
    placement: 'top-end',
    label: () => text.actions,
  })
  menu.list.append(...[...actions].reverse())
  return { button, menu }
}

function selectionText(
  record: ArmySelection | null,
  text: ArmyText,
  readOnly: boolean,
) {
  if (!record) return readOnly ? text.unavailable : text.choose
  const stack = `${record.unit.name} × ${record.unit.count}`
  return readOnly ? stack : `${stack} · ${text.destination}`
}

export function createArmyDock({
  text,
  session,
  readOnly,
  onInfo,
  onManage,
}: ArmyDockOptions): ArmyDock {
  const element = document.createElement('footer')
  element.id = 'army-options'
  element.className = 'army-dock'
  const status = document.createElement('p')
  status.className = 'army-selection'
  status.setAttribute('role', 'status')
  status.textContent = selectionText(null, text, readOnly)
  const tools = document.createElement('div')
  tools.className = 'army-transfer-tools'
  const { label, split } = createSplitField(text)
  const amountField = createAmountField(text)
  const amount = amountField.input
  const actions: HTMLButtonElement[] = []

  function addAction(name: string, handler: SlotAction) {
    if (!handler) return
    const button = createUIElement('button')
    button.type = 'button'
    button.textContent = name
    button.disabled = true
    bindPress(button, () => {
      const { pending, selection } = session
      if (selection && !pending) handler(selection.army, selection.slot)
    })
    actions.push(button)
  }

  if (!readOnly) addAction(text.manage, onManage)
  addAction(text.details, onInfo)
  if (!readOnly) tools.append(label, amountField.element)
  const more = createMoreMenu(tools, actions, text)
  element.append(status, tools)
  split.addEventListener('change', () => {
    const { selection } = session
    amount.disabled = !split.checked || !selection || selection.unit.count < 2
  })

  return {
    element,
    status,
    split,
    amount,
    show(record) {
      const count = record ? record.unit.count : 2
      split.disabled = !record || count < 2
      if (split.disabled) split.checked = false
      amount.disabled = !split.checked
      amount.max = String(count - 1)
      amount.value = String(Math.max(1, Math.floor(count / 2)))
      for (const action of actions) action.disabled = !record
      if (more) {
        more.button.disabled = !record
        if (more.button.disabled) more.menu.close(false)
      }
      status.textContent = selectionText(record, text, readOnly)
    },
    lock(message) {
      split.disabled = true
      amount.disabled = true
      for (const action of actions) action.disabled = true
      status.textContent = message
    },
  }
}
