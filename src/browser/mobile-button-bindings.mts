import { battlePresses, inspectStackPress } from './battle-presses.mjs'
import { bindButtonPresses } from './button-presses.mjs'
import { exchangeOrders } from './engine/army-orders.mjs'
import {
  gameOrders,
  mapOrders,
  onlineOrders,
  windowOrders,
} from './engine/game-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import {
  creatureOrders,
  marketOrders,
  recruitmentOrders,
} from './engine/town-orders.mjs'
import { mapPresses } from './map-presses.mjs'
import { required } from './required-value.mjs'
import { townPresses } from './town-presses.mjs'

import type { DataPress, PressTable } from './button-presses.mjs'
import type { MobileButtonBindingsOptions } from './mobile-button-bindings.types.mjs'

const ONLINE_TURN_LIMITS = [0, 1, 2, 3, 5, 10]
const HERO_SCROLL_FRACTION = 0.8
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function nextTurnLimit(current: number | undefined): number {
  const index = ONLINE_TURN_LIMITS.indexOf(current || 0)
  const next = (index + 1) % ONLINE_TURN_LIMITS.length

  return required(ONLINE_TURN_LIMITS[next], 'online turn limit')
}

function onlineCommands(options: MobileButtonBindingsOptions): PressTable {
  const { command, lobby } = options

  function openOnline(): void {
    lobby.show()
    options.refreshControls()
  }

  function createRoom(): void {
    onlineOrders.createRoom(command)
  }

  function chooseSave(): void {
    onlineOrders.chooseSave(command)
  }

  function changeTurnLimit(): void {
    const limit = nextTurnLimit(options.current().onlineTurnMinutes)
    onlineOrders.setTurnLimit(command, limit)
  }

  function joinInvitedRoom(): void {
    command(orderCodes.joinInvitedRoom)
  }

  return {
    'online-mobile': openOnline,
    'online-scenario': lobby.openScenarios,
    'online-create': createRoom,
    'online-save': chooseSave,
    'online-timer': changeTurnLimit,
    'online-invitation': joinInvitedRoom,
  }
}

function gameCommands(options: MobileButtonBindingsOptions): PressTable {
  const { command, sheet, heroEquipment } = options

  function closeMarket(): void {
    marketOrders.close(command)
  }

  function closeExchange(): void {
    exchangeOrders.finish(command)
  }

  function closePresentation(): void {
    creatureOrders.close(command)
  }

  function goBack(): void {
    windowOrders.cancel(command)
  }

  function accept(): void {
    windowOrders.confirm(command)
  }

  function startGame(): void {
    gameOrders.startGame(command)
  }

  return {
    army: options.openArmy,
    build: options.openTownBuildings,
    'market-mobile': options.openMarketplace,
    'market-back': closeMarket,
    'exchange-mobile': options.openHeroExchange,
    'exchange-close': closeExchange,
    'hero-mobile': heroEquipment.showMobile,
    'hero-back': heroEquipment.showMobile,
    'presentation-back': closePresentation,
    'commander-mobile': options.openCommander,
    'close-sheet': sheet.close,
    back: goBack,
    accept,
    begin: startGame,
    'zoom-in': options.zoomIn,
    'zoom-out': options.zoomOut,
    'town-view': options.changeTownView,
  }
}

export function bindMobileButtons(options: MobileButtonBindingsOptions): void {
  const {
    root,
    body,
    navigation,
    current,
    command,
    notify,
    battle,
    sheet,
    recruitment,
  } = options

  function selectHero(value: string): void {
    options.clearHeroFocus()
    mapOrders.selectHero(command, Number(value))
  }

  function scrollHeroes(value: string): void {
    const list = navigation.querySelector('.hero-movement-list')
    if (list) {
      const left = Number(value) * list.clientWidth * HERO_SCROLL_FRACTION
      const behavior = matchMedia(REDUCED_MOTION).matches ? 'instant' : 'smooth'
      list.scrollBy({ left, behavior })
    }
  }

  function sheetOpen(): boolean {
    return Boolean(sheet.currentKind())
  }

  function showWeeklyRecruits(): void {
    sheet.open('weekly-recruits', 'Weekly recruits')
    recruitmentOrders.showWeekly(command, true)
    options.weeklyRecruits.open(current())
  }

  const town = townPresses({
    getState: current,
    getRecruitAmount: recruitment.getAmount,
    send: command,
    notify,
    onRecruit: recruitment.begin,
    onRecruitCancelled: recruitment.forget,
    isSheetOpen: sheetOpen,
    showWeeklyRecruits,
  })
  const adventure = mapPresses({
    body,
    getState: current,
    send: command,
    notify,
    openSheet: sheet.open,
    closeSheet: sheet.close,
    isSheetOpen: sheetOpen,
    forgetMove: options.forgetMove,
    resetView: options.resetView,
    showHeroArmy: options.heroEquipment.showArmy,
  })

  const keyed: readonly DataPress[] = [
    ['heroIndex', selectHero],
    ['heroScroll', scrollHeroes],
    inspectStackPress(battle),
  ]
  const named = [
    battlePresses(battle),
    town,
    adventure,
    onlineCommands(options),
    gameCommands(options),
  ]
  bindButtonPresses(root, keyed, named)
}
