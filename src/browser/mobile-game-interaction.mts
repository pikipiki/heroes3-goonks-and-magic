import { battleCapabilities } from './battle-phase.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createMobileBattleSelection } from './mobile-battle-selection.mjs'
import {
  bindMobileButtons,
  mobileBattleButtons,
} from './mobile-button-bindings.mjs'
import { limitZoom } from './scene-camera.mjs'

import type { BattlePressOptions } from './battle-presses.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type {
  MobileGameInteraction,
  MobileGameInteractionOptions,
} from './mobile-game-interaction.types.mjs'

const ZOOM_FACTOR = 1.25

function bindGameButtons(
  options: MobileGameInteractionOptions,
  battle: BattlePressOptions,
  resetView: () => void,
): void {
  const {
    mounted,
    model,
    engine,
    input,
    session,
    views,
    menus,
    overlays,
    resetGestures,
    controls,
  } = options
  const { root, body } = mounted.shell
  const { sceneLabels, panels } = mounted.scenery
  const { armySheet, sheet } = overlays
  const { heroMove, command } = engine
  const { onlineLobby, recruitment, marketplace, heroExchange } = menus
  const { dialogPresentation, weeklyRecruits } = mounted

  bindMobileButtons({
    root,
    body,
    navigation: panels.navigation,
    current: () => model.engine,
    command,
    notify: input.notify,
    battle,
    sheet,
    recruitment,
    weeklyRecruits,
    heroEquipment: views.heroEquipment,
    lobby: onlineLobby,
    openArmy: armySheet.open,
    openTownBuildings: () => void session.townBuildings.open(),
    openMarketplace: () => marketplace.showMobile(),
    openHeroExchange: heroExchange.showMobile,
    openCommander: dialogPresentation.show,
    clearHeroFocus: () => {
      model.selectedPoint = null
      model.focus = null
      resetGestures()
    },
    forgetMove: () => {
      heroMove.forget()
      model.selectedPoint = null
    },
    resetView,
    zoomIn: () => {
      model.zoom = limitZoom(model.zoom * ZOOM_FACTOR)
    },
    zoomOut: () => {
      model.zoom = limitZoom(model.zoom / ZOOM_FACTOR)
    },
    changeTownView: () => {
      model.townWhole = !model.townWhole
      model.focus = null
      resetGestures()
      sceneLabels.labelTownZoom(model.townWhole)
      controls()
    },
    refreshControls: controls,
  })
}

function watchInputPreferences(options: MobileGameInteractionOptions): void {
  const { mounted, model, engine, overlays, controls, combatPanel } = options

  function openArmy(): void {
    engine.command(orderCodes.closeHero)
    overlays.armySheet.open()
  }

  function changeBattlePreference(): void {
    if (model.engine.mode === 'battle') {
      model.selectedPoint = null
      controls()
      combatPanel.render()
    }
  }

  function changeMapPreference(): void {
    engine.heroMove.forget()
    if (model.engine.mode === 'map') {
      model.selectedPoint = null
    }
  }

  mounted.shell.root.addEventListener('goonk-open-army', openArmy)
  window.addEventListener(
    'goonk-battle-click-preference',
    changeBattlePreference,
  )
  window.addEventListener('goonk-map-click-preference', changeMapPreference)
}

export function bindMobileGameInteraction(
  options: MobileGameInteractionOptions,
): MobileGameInteraction {
  const {
    model,
    engine,
    input,
    battleDisplay,
    combatPanel,
    overlays,
    controls,
    showInspection,
  } = options
  const { director, cameraView } = battleDisplay
  const { command, combatOrders } = engine
  const { mobilePointer, notify } = input

  function resetView(): void {
    model.zoom = 1
    model.focus = null
    options.resetGestures()
  }

  function choosePoint(point: BattlePoint): void {
    selectBattlePoint(point)
  }

  const battle = mobileBattleButtons({
    model,
    director,
    orders: combatOrders,
    picker: combatPanel,
    pointer: mobilePointer.send,
    command,
    notify,
    closeSheet: overlays.sheet.close,
    choosePoint,
    showInspection,
    refreshControls: controls,
  })
  bindGameButtons(options, battle, resetView)
  watchInputPreferences(options)
  const selectBattlePoint = createMobileBattleSelection({
    current: () => model.engine,
    capabilities: () => battleCapabilities(combatOrders.effectiveBattle()),
    getPrevious: () => (model.battleMove ? model.selectedPoint : null),
    setSelection: (point) => {
      model.selectedPoint = point
    },
    setMoving: (moving) => {
      model.battleMove = moving
    },
    spellPending: () => Boolean(combatOrders.pendingSpell()),
    vertical: cameraView.verticalActive,
    confirm: (point) => director.confirm(model.engine, point),
    pointer: mobilePointer.send,
    command,
    notify,
    renderPanel: combatPanel.render,
    renderControls: controls,
  })

  return { selectBattlePoint, resetView }
}
