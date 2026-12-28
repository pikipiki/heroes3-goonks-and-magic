import { useActionDock } from './action-dock.mjs'
import { screenContract, screenSelector } from './contracts.mjs'
import { useScreenControls } from './controls.mjs'
import { useHeroNavigation } from './hero-navigation.mjs'
import { isReactHeroShell, useHeroSummary } from './hero-summary.mjs'
import { closeDetachedMenu } from './menu.mjs'
import { useModalBoundary } from './modal-boundary.mjs'
import { usePurchaseContext } from './purchase-context.mjs'
import { useRailChrome } from './rail-chrome.mjs'
import {
  applyScreenHeader,
  ensureScreenDock,
  findScreenElement,
  normalizeBackLabels,
} from './screen-header.mjs'

import type { ActionDockOptions } from './action-dock.types.mjs'
import type { ScreenContract } from './contracts.mjs'
import type {
  ScreenInstallation,
  ScreenScope,
  ScreenSessionOwner,
} from './screen.types.mjs'

const MODAL_LAYOUTS = new Set(['commander', 'message', 'dialog'])
const DEFAULT_DOCK_LIMIT = 3
const ARMY_DOCK = '.hero-army-dock-tools'
const SESSION_KEY = Symbol.for('heroes-goonk.ui-components')
const SESSION_OWNER: ScreenSessionOwner = globalThis
const OBSERVER_OPTIONS: MutationObserverInit = {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['hidden', 'disabled'],
}

function moveHeaderActions(root: HTMLElement, contract: ScreenContract): void {
  const selectors = [contract.headerActions, contract.extraActions].filter(
    (selector): selector is string =>
      selector !== undefined && selector.length > 0,
  )

  for (const selector of selectors) {
    for (const button of root.querySelectorAll(selector)) {
      const dock = ensureScreenDock(root, contract)
      const actions = dock.querySelector(':scope>.ui-action-group') ?? dock
      if (!actions.contains(button)) {
        actions.append(button)
      }
    }
  }
}

function liftDock(root: HTMLElement, contract: ScreenContract): Element | null {
  const dock =
    findScreenElement(root, contract.dock) ??
    root.querySelector(':scope>footer.ui-action-dock')
  if (!dock) {
    return null
  }

  const lift = contract.liftDock
  if (!lift) {
    return dock
  }

  const shouldLift = lift === true || dock.matches(lift)
  if (shouldLift && dock.parentElement !== root) {
    root.append(dock)
  }

  return dock
}

function keepArmyBack(
  buttons: readonly HTMLButtonElement[],
): readonly HTMLButtonElement[] {
  return buttons.filter((button) => button.hasAttribute('data-hero-army-back'))
}

function keepExchangeDetails(
  buttons: readonly HTMLButtonElement[],
): readonly HTMLButtonElement[] {
  return buttons.filter((button) =>
    button.hasAttribute('data-exchange-details'),
  )
}

function actionDockOptions(
  root: HTMLElement,
  dock: Element,
  contract: ScreenContract,
): ActionDockOptions {
  const army = dock.matches(ARMY_DOCK)
  const overflow = !root.matches('#game-menu')
  const defaultLimit = contract.dockLimit ?? DEFAULT_DOCK_LIMIT
  const limit = army ? 1 : defaultLimit
  if (army) {
    const keepButtons = keepArmyBack

    return { overflow, limit, keepButtons }
  }

  if (dock.matches('.exchange-actions')) {
    const keepButtons = keepExchangeDetails

    return { overflow, limit, keepButtons }
  }

  return { overflow, limit }
}

function prepareDock(root: HTMLElement, contract: ScreenContract): void {
  const dock = liftDock(root, contract)
  if (!dock) {
    return
  }

  if (contract.status) {
    for (const status of root.querySelectorAll(contract.status)) {
      if (status.parentElement !== dock) {
        dock.prepend(status)
      }
    }
  }

  useActionDock(dock, actionDockOptions(root, dock, contract))
}

function applyChrome(root: HTMLElement): void {
  const mobileApp = root.closest<HTMLElement>('#mobile-app')
  if (mobileApp) {
    usePurchaseContext(mobileApp)
    useRailChrome(mobileApp)
  }
}

export function applyScreenComponents(root: HTMLElement): void {
  const contract = screenContract(root)
  if (!contract) {
    return
  }

  useModalBoundary(root, contract)
  if (isReactHeroShell(root)) {
    applyChrome(root)

    return
  }

  root.classList.toggle('ui-modal-layout', MODAL_LAYOUTS.has(contract.name))
  if (contract.modalContent) {
    for (const content of root.querySelectorAll(contract.modalContent)) {
      content.classList.add('ui-modal-content')
    }
  }

  root.dataset.uiScreen = contract.name
  root.dataset.uiApp = 'heroes'
  root.classList.toggle('ui-screen-layout', Boolean(contract.body))
  if (contract.body) {
    for (const body of root.querySelectorAll(contract.body)) {
      body.classList.add('ui-screen-content')
    }
  }

  const header = findScreenElement(root, contract.header)
  if (!header) {
    useScreenControls(root)

    return
  }

  if (contract.liftHeader && header.parentElement !== root) {
    root.prepend(header)
  }

  if (contract.name === 'hero') {
    useHeroSummary(root, header)
  }

  header.classList.add('ui-screen-header')
  header.classList.toggle('ui-rail-header', Boolean(contract.railHeader))
  applyScreenHeader(root, header, contract)
  moveHeaderActions(root, contract)
  prepareDock(root, contract)
  normalizeBackLabels(root)
  useScreenControls(root)
  const tabs = root.querySelector<HTMLElement>('.hero-bag-tabs')
  if (tabs) {
    useHeroNavigation(tabs)
  }

  applyChrome(root)
}

function isElement(node: Node): node is Element {
  return node.nodeType === Node.ELEMENT_NODE
}

export function refreshScreenComponents(
  scope: ScreenScope = document.body,
): void {
  closeDetachedMenu()
  if ('matches' in scope && scope.matches(screenSelector)) {
    applyScreenComponents(scope)
  }

  for (const root of scope.querySelectorAll<HTMLElement>(screenSelector)) {
    applyScreenComponents(root)
  }
}

function collectScreens(node: Node, pending: Set<HTMLElement>): void {
  const element = isElement(node) ? node : node.parentElement
  if (!element) {
    return
  }

  const root = element.closest<HTMLElement>(screenSelector)
  if (root) {
    pending.add(root)
  }

  for (const child of element.querySelectorAll<HTMLElement>(screenSelector)) {
    pending.add(child)
  }
}

export function installScreenComponents(
  scope: ScreenScope = document.body,
): ScreenInstallation {
  const existing = SESSION_OWNER[SESSION_KEY]
  if (existing) {
    return existing
  }

  let queued = false
  const pending = new Set<HTMLElement>()

  function flush(): void {
    queued = false
    observer.disconnect()
    try {
      closeDetachedMenu()
      for (const root of pending) {
        if (root.isConnected) {
          applyScreenComponents(root)
        }
      }

      pending.clear()
    } finally {
      observer.observe(scope, OBSERVER_OPTIONS)
    }
  }

  function recordChanges(records: MutationRecord[]): void {
    for (const record of records) {
      collectScreens(record.target, pending)
      if (record.type === 'childList') {
        for (const node of record.addedNodes) {
          collectScreens(node, pending)
        }
      }
    }

    if (!queued && pending.size > 0) {
      queued = true
      queueMicrotask(flush)
    }
  }

  const observer = new MutationObserver(recordChanges)
  refreshScreenComponents(scope)
  observer.observe(scope, OBSERVER_OPTIONS)

  function refresh(): void {
    refreshScreenComponents(scope)
  }

  function onResize(): void {
    if (!queued) {
      queued = true
      requestAnimationFrame(() => {
        queued = false
        refresh()
      })
    }
  }

  window.addEventListener('goonk-language', refresh)
  window.addEventListener('resize', onResize)

  function dispose(): void {
    observer.disconnect()
    pending.clear()
    window.removeEventListener('goonk-language', refresh)
    window.removeEventListener('resize', onResize)
    delete SESSION_OWNER[SESSION_KEY]
  }

  const screenApi = { refresh, dispose }
  SESSION_OWNER[SESSION_KEY] = screenApi

  return screenApi
}

export function useScreenComponents(
  root: HTMLElement,
): Pick<ScreenInstallation, 'refresh'> {
  installScreenComponents()
  applyScreenComponents(root)

  function refresh(): void {
    applyScreenComponents(root)
  }

  return { refresh }
}
