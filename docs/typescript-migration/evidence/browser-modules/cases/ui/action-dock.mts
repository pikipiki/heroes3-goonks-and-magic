import '../../dom-environment.mjs'

type ActionDock =
  typeof import('../../../../../../src/browser/ui/action-dock.mjs')

function control(label: string, style?: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.textContent = label
  if (style) {
    button.className = style
  }

  return button
}

function directLabels(parent: Element): (string | null)[] {
  return Array.from(
    parent.querySelectorAll(':scope > button:not(.ui-overflow-trigger)'),
    (button) => button.textContent,
  )
}

function triggerOf(dock: HTMLElement): HTMLButtonElement {
  const trigger = dock.querySelector(':scope > .ui-overflow-trigger')
  if (!(trigger instanceof HTMLButtonElement)) {
    throw new Error('The dock did not provide an overflow button')
  }

  return trigger
}

function menuOf(trigger: HTMLButtonElement): Element {
  const menuId = trigger.getAttribute('aria-controls')
  const menu = menuId ? trigger.ownerDocument.getElementById(menuId) : null
  if (!menu) {
    throw new Error('The overflow button did not provide its menu')
  }

  return menu
}

function dormantDock(module: ActionDock): unknown {
  const dock = document.createElement('footer')
  const first = control('First')
  const second = control('Second')
  const third = control('Third')
  const foreign = control('External', 'ui-overflow-trigger')
  const filler = document.createElement('span')
  dock.append(first, second, third, foreign, filler)

  const missingDock = module.useActionDock(null)
  const missingArgument = module.useActionDock(undefined)
  module.closeActionDockMenu(dock)
  module.restoreActionDock(dock)
  const noOptions = module.useActionDock(dock)
  module.closeActionDockMenu(dock)
  module.restoreActionDock(dock)
  module.restoreActionDock(dock)

  const thirdRetained = dock.children[2] === third
  const externalRetained = dock.children[3] === foreign
  const fillerRetained = dock.children[4] === filler

  return {
    missingDock,
    missingArgument,
    noOptions,
    thirdRetained,
    externalRetained,
    fillerRetained,
    direct: directLabels(dock),
    classes: dock.className,
    actions: dock.getAttribute('data-ui-actions'),
    variants: [first, second, third, foreign].map(
      (button) => button.dataset['uiVariant'],
    ),
  }
}

function overflowAndRestore(module: ActionDock): unknown {
  const dock = document.createElement('footer')
  const first = control('First')
  const primary = control('Confirm', 'primary')
  const ordinary = control('Secondary')
  const hidden = control('Hidden')
  const exit = control('⬅ Annuler')
  const nested = document.createElement('div')
  const alternate = control('Alternate')
  const childPrimary = control('Nested primary')
  const childOverflow = control('Nested secondary')
  nested.className = 'ui-action-group'
  hidden.hidden = true
  nested.append(childPrimary, childOverflow, alternate, control('Nested extra'))
  dock.append(first, primary, ordinary, hidden, exit, nested)
  document.body.append(dock)

  try {
    module.useActionDock(dock, { surface: 'fixture' })
    const trigger = triggerOf(dock)
    const menu = menuOf(trigger)
    const groupTrigger = triggerOf(nested)
    const before = {
      labels: directLabels(dock),
      groupLabels: directLabels(nested),
      menuLabels: directLabels(menu),
      groupMenuLabels: directLabels(menuOf(groupTrigger)),
      keepsPrimary: primary.parentElement === dock,
      keepsExit: exit.parentElement === dock,
      keepsHidden: hidden.parentElement === dock,
      groupIsMarked: nested.hasAttribute('data-ui-actions'),
      groupSurface: nested.getAttribute('data-ui-surface'),
      menuRole: menu.getAttribute('role'),
      itemRole: ordinary.getAttribute('role'),
      surface: dock.getAttribute('data-ui-surface'),
      name: trigger.getAttribute('aria-label'),
      text: trigger.textContent,
    }

    module.useActionDock(dock, { moreLabel: 'Details' })
    const sameTrigger = triggerOf(dock) === trigger
    const sameMenu = menuOf(trigger) === menu
    const customLabel = trigger.textContent
    trigger.click()
    const expanded = trigger.getAttribute('aria-expanded')
    first.focus()
    module.closeActionDockMenu(dock)
    const closed = trigger.getAttribute('aria-expanded')
    const preservedExternalFocus = document.activeElement === first

    ordinary.setAttribute('role', 'switch')
    module.useActionDock(dock, { overflow: false })
    const restored = {
      labels: directLabels(dock),
      keepsFirst: first.parentElement === dock,
      keepsOrdinary: ordinary.parentElement === dock,
      retainsRole: ordinary.getAttribute('role'),
      removesMenuRole: first.getAttribute('role'),
      removesTrigger: !trigger.isConnected,
      removesMenu: !menu.isConnected,
      removesGroupTrigger: !groupTrigger.isConnected,
      surface: dock.getAttribute('data-ui-surface'),
    }

    return {
      before,
      sameTrigger,
      sameMenu,
      customLabel,
      expanded,
      closed,
      preservedExternalFocus,
      restored,
    }
  } finally {
    module.restoreActionDock(dock)
    module.restoreActionDock(nested)
    dock.remove()
  }
}

function overrideAndRestore(module: ActionDock): unknown {
  const dock = document.createElement('footer')
  const first = control('First')
  const chosen = control('Chosen')
  const exit = control('Back')
  const hidden = control('Hidden')
  const observed: (string | null)[] = []
  let calls = 0

  function keepButtons(
    buttons: readonly HTMLButtonElement[],
  ): readonly HTMLButtonElement[] {
    observed.push(...buttons.map((button) => button.textContent))

    return [chosen]
  }

  function recordClick(): void {
    calls += 1
  }

  chosen.addEventListener('click', recordClick)
  hidden.hidden = true
  dock.append(first, chosen, exit, hidden)
  document.body.append(dock)

  try {
    module.useActionDock(dock, { limit: 1, keepButtons })
    const trigger = triggerOf(dock)
    const menu = menuOf(trigger)
    const menuOrder = directLabels(menu)
    const chosenStayed = chosen.parentElement === dock
    const exitMoved = exit.parentElement === menu
    chosen.click()
    trigger.remove()
    module.restoreActionDock(dock)
    const restoredIdentities = [first, chosen, exit, hidden].map(
      (button) => button.parentElement === dock,
    )
    chosen.click()
    const afterRestore = {
      order: directLabels(dock),
      roles: [first, chosen, exit].map((button) => button.getAttribute('role')),
      disposed: !menu.isConnected,
      restoredIdentities,
    }
    module.useActionDock(dock, { limit: 1 })
    const nextTrigger = triggerOf(dock)
    const newTrigger = nextTrigger !== trigger
    const newMenu = menuOf(nextTrigger) !== menu
    const fallbackKeptFirst = first.parentElement === dock

    return {
      observed,
      menuOrder,
      chosenStayed,
      exitMoved,
      calls,
      afterRestore,
      newTrigger,
      newMenu,
      fallbackKeptFirst,
    }
  } finally {
    module.restoreActionDock(dock)
    dock.remove()
  }
}

function refreshedDock(module: ActionDock): unknown {
  const dock = document.createElement('footer')
  const originalFirst = control('Original first')
  const originalSecond = control('Original second')
  dock.append(originalFirst, originalSecond)
  document.body.append(dock)

  try {
    module.useActionDock(dock, { limit: 1 })
    const originalTrigger = triggerOf(dock)
    const oldMenu = menuOf(originalTrigger)
    const updatedFirst = control('Updated first')
    const updatedSecond = control('Updated second')
    dock.replaceChildren(updatedFirst, updatedSecond)

    module.useActionDock(dock, { limit: 1 })
    const updatedTrigger = triggerOf(dock)
    const updatedMenu = menuOf(updatedTrigger)
    const originalForgotten =
      !dock.contains(originalFirst) && !dock.contains(originalSecond)
    const newNodesOwned =
      updatedFirst.parentElement === dock &&
      updatedSecond.parentElement === updatedMenu

    module.restoreActionDock(dock)
    const sameNodes =
      dock.children[0] === updatedFirst && dock.children[1] === updatedSecond

    return {
      newTrigger: updatedTrigger !== originalTrigger,
      oldMenuDisposed: !oldMenu.isConnected,
      originalForgotten,
      newNodesOwned,
      sameNodes,
    }
  } finally {
    module.restoreActionDock(dock)
    dock.remove()
  }
}

export default function actionDockCases(): Iterable<
  readonly [string, (module: ActionDock) => unknown]
> {
  return [
    ['nullable dock, default limit and unrelated children', dormantDock],
    [
      'nested overflow, defaults, close without refocus and preservation',
      overflowAndRestore,
    ],
    [
      'custom retention, detached trigger, restore and reattach',
      overrideAndRestore,
    ],
    [
      'native refresh replaces children without resurrecting old actions',
      refreshedDock,
    ],
  ]
}
