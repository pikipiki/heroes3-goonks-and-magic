import { readMessage } from './mui-runtime.mjs'
import { getLanguage } from '../locale-state.mjs'
import { createPopupMenu } from './menu.mjs'
import { createMaterialElement } from './mui-runtime.mjs'
import { decorateButton, uiText } from './primitives.mjs'

import type {
  ActionDockOptions,
  DockOverflow,
  DockRecord,
} from './action-dock.types.mjs'

export type { ActionDockOptions } from './action-dock.types.mjs'

const RECORDS = new WeakMap<Element, DockRecord>()
const EXIT_LABEL = /^(?:[←↩⬅]\s*)?(?:Back|Retour|Cancel|Annuler)$/iu
const DEFAULT_LIMIT = 3
const OVERFLOW_TRIGGER_CLASS = 'ui-overflow-trigger'
const ACTION_GROUP = ':scope>.ui-action-group'

function removeMenuRole(button: HTMLButtonElement): void {
  if (button.getAttribute('role') === 'menuitem') {
    button.removeAttribute('role')
  }
}

function removeOverflow(dock: Element, record: DockRecord): void {
  const overflow = record.overflow
  if (!overflow) {
    return
  }

  const { trigger, menu } = overflow
  const anchor = trigger.parentElement === dock ? trigger : null
  for (const button of record.buttons) {
    if (menu.list.contains(button)) {
      dock.insertBefore(button, anchor)
      removeMenuRole(button)
    }
  }

  menu.dispose()
  trigger.remove()
  record.overflow = null
}

function recordFor(dock: Element): DockRecord {
  let record = RECORDS.get(dock)
  const overflow = record?.overflow
  if (overflow && !dock.contains(overflow.trigger)) {
    overflow.menu.dispose()
    RECORDS.delete(dock)
    record = undefined
  }

  if (!record) {
    record = { buttons: [], overflow: null }
    RECORDS.set(dock, record)
  }

  return record
}

function readButtons(dock: Element, record: DockRecord): void {
  const found = Array.from(dock.children).filter(
    (node): node is HTMLButtonElement => {
      const available = !node.classList.contains(OVERFLOW_TRIGGER_CLASS)
      const isButton =
        node.tagName === 'BUTTON' && node !== record.overflow?.trigger

      return isButton && available
    },
  )
  for (const button of found) {
    if (!record.buttons.includes(button)) {
      record.buttons.push(button)
    }
  }

  record.buttons = record.buttons.filter(
    (button) =>
      dock.contains(button) || record.overflow?.menu.list.contains(button),
  )
  for (const button of record.buttons) {
    decorateButton(button)
  }
}

function accessibleMoreLabel(): string {
  return readMessage('common.moreActions', getLanguage())
}

function createOverflow(dock: Element): DockOverflow {
  const trigger = createMaterialElement('button')
  trigger.type = 'button'
  trigger.className = OVERFLOW_TRIGGER_CLASS
  decorateButton(trigger)
  dock.append(trigger)
  const menu = createPopupMenu({
    anchor: trigger,
    container: dock,
    placement: 'top-end',
    label: accessibleMoreLabel,
  })

  return { trigger, menu }
}

function defaultButtons(
  shown: readonly HTMLButtonElement[],
): HTMLButtonElement[] {
  const primary = shown.find(
    (button) =>
      button.classList.contains('primary') ||
      button.dataset.uiVariant === 'filled',
  )
  const exit = shown.find((button) =>
    EXIT_LABEL.test(String(button.textContent).trim()),
  )
  const first = primary ?? shown[0]

  return [first, exit].filter((button) => button !== undefined)
}

function distributeButtons(
  dock: Element,
  overflow: DockOverflow,
  buttons: readonly HTMLButtonElement[],
  kept: ReadonlySet<HTMLButtonElement>,
): void {
  const { trigger, menu } = overflow
  for (const button of buttons) {
    const staysInDock = kept.has(button) || button.hidden
    const destination = staysInDock ? dock : menu.list
    if (button.parentElement !== destination) {
      if (staysInDock) {
        dock.insertBefore(button, trigger)
      } else {
        menu.list.append(button)
      }
    }

    if (staysInDock) {
      removeMenuRole(button)
    } else {
      button.setAttribute('role', 'menuitem')
    }
  }
}

export function useActionDock(
  dock: Element | null | undefined,
  {
    overflow = true,
    limit = DEFAULT_LIMIT,
    keepButtons,
    moreLabel,
    surface,
  }: ActionDockOptions = {},
): void {
  if (!dock) {
    return
  }

  dock.classList.add('ui-action-dock')
  dock.setAttribute('data-ui-actions', '')
  if (surface) {
    dock.setAttribute('data-ui-surface', surface)
  }

  for (const group of dock.querySelectorAll(ACTION_GROUP)) {
    useActionDock(group, { overflow, limit })
  }

  const record = recordFor(dock)
  readButtons(dock, record)
  const shown = record.buttons.filter((button) => !button.hidden)
  const defaults = defaultButtons(shown)
  const collapse = overflow && shown.length > limit
  if (!collapse) {
    removeOverflow(dock, record)

    return
  }

  const popup = record.overflow ?? createOverflow(dock)
  record.overflow = popup
  const label = moreLabel || uiText('More', 'Plus')
  if (popup.trigger.textContent !== label) {
    popup.trigger.textContent = label
  }

  popup.trigger.setAttribute('aria-label', accessibleMoreLabel())
  const kept = new Set(keepButtons ? keepButtons(shown) : defaults)
  distributeButtons(dock, popup, record.buttons, kept)
}

export function closeActionDockMenu(dock: Element): void {
  RECORDS.get(dock)?.overflow?.menu.close(false)
}

export function restoreActionDock(dock: Element): void {
  const record = RECORDS.get(dock)
  if (!record) {
    return
  }

  removeOverflow(dock, record)
  RECORDS.delete(dock)
}
