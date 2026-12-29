import { createActionFeedback } from './action-feedback.mjs'
import { panMap, sendOrder } from './engine/engine-gate.mjs'
import { createLoadingState } from './loading-state.mjs'
import { createMenuLaunch } from './menu-launch.mjs'
import { createMobileCombatOrders } from './mobile-combat-orders.mjs'
import { watchMobileNotice } from './mobile-engine-events.mjs'
import { createMobileOrders } from './mobile-orders.mjs'
import { createMobilePointer } from './mobile-pointer.mjs'
import { protectTouchClicks } from './mobile-press.mjs'
import { createMapPan } from './mobile-viewport.mjs'
import { createNewBuilding } from './new-building.mjs'
import { createConstructionWait, createHeroMoveWait } from './screen-orders.mjs'

import type { MenuLaunchOptions } from './menu-launch.mjs'
import type {
  MobileEngineControls,
  MobileEngineControlOptions,
  MobileNativeInput,
  MobileNativeInputOptions,
} from './mobile-engine-controls.types.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'

const MENU_CONFIRM_INTERVAL = 500
const RECEIPT_INTERVAL = 250
const NOTICE_DURATION = 2800

export function createMobileEngineControls(
  options: MobileEngineControlOptions,
): MobileEngineControls {
  const { root, model, home } = options
  const feedback = createActionFeedback(root)
  const loadingState = createLoadingState(root)
  const launch = createMenuLaunch({ onChange: showLaunch })
  setInterval(recheckLaunch, MENU_CONFIRM_INTERVAL)
  const heroMove = createHeroMoveWait()
  const construction = createConstructionWait()
  const newBuilding = createNewBuilding(options.highlightBuilding)
  const command = createMobileOrders({
    current,
    construction,
    forgetBuilding: newBuilding.forget,
    launch,
    feedback,
    beginTransition: options.beginTransition,
    sendOrder,
  })
  const combatOrders = createMobileCombatOrders({
    current,
    command,
    clearSelection,
    clearBattleMove,
    sheetOpen,
    closeSheet: options.closeSheet,
    refresh,
    notify: options.notify,
  })

  function showLaunch(
    value: Parameters<NonNullable<MenuLaunchOptions['onChange']>>[0],
  ): void {
    if (value?.failed) {
      feedback.clear()
    }

    home.showLaunch(value)
  }

  function recheckLaunch(): void {
    if (!document.hidden) {
      launch.tick()
    }
  }

  function current(): MobileEngineState {
    return model.engine
  }

  function clearSelection(): void {
    model.selectedPoint = null
  }

  function clearBattleMove(): void {
    model.battleMove = false
  }

  function sheetOpen(): boolean {
    return Boolean(options.currentSheet())
  }

  function refresh(): void {
    options.renderBattlePanel()
    options.renderControls()
  }

  return {
    feedback,
    loadingState,
    launch,
    heroMove,
    construction,
    newBuilding,
    command,
    combatOrders,
  }
}

export function createMobileNativeInput(
  options: MobileNativeInputOptions,
): MobileNativeInput {
  const { root, toast, toastMount, model, currentSheet } = options
  let noticeEnd = Infinity
  const mobilePointer = createMobilePointer()
  setInterval(checkReceipts, RECEIPT_INTERVAL)
  const touches = protectTouchClicks(root, { context: touchContext })
  const mapPan = createMapPan(panMap)
  watchMobileNotice(keepNativeNotice)

  function checkReceipts(): void {
    options.refreshCombatOrders()
    if (Date.now() >= noticeEnd) {
      toastMount.hide()
    }

    mobilePointer.expire()
  }

  function touchContext(): string {
    return `${model.engine.mode}:${currentSheet()}:${model.engine.heroId}:${model.engine.activeStack}`
  }

  function notify(message: string, duration = NOTICE_DURATION): void {
    toastMount.show()
    toast.textContent = message
    noticeEnd = Date.now() + duration
  }

  function keepNativeNotice(message: string): void {
    notify(message, Infinity)
  }

  return { mobilePointer, touches, mapPan, notify }
}
