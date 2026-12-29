import { sendOrder } from './engine/engine-gate.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { escapeUI as escape } from './ui/primitives.mjs'
import { createPanelMount } from './ui/material-components.mjs'
import { setClickHandler } from './ui/material-components.mjs'
import { registerMobileMount } from './mobile-shell-mount.mjs'
import { mountMobileParts } from './mobile-mount-parts.mjs'
import { limitZoom } from './scene-camera.mjs'
import { connectMobileSheet } from './mobile-sheet.mjs'
import { translate } from './i18n.mjs'
import { createMobileArtwork } from './mobile-artwork.mjs'
import { createArmySheet } from './army-sheet.mjs'
import {
  bindMobileButtons,
  mobileBattleButtons,
} from './mobile-button-bindings.mjs'
import { createRecruitmentBatch } from './recruitment-batch.mjs'
import { createMobileBattleSelection } from './mobile-battle-selection.mjs'
import {
  createMobileBattleInspection,
  createMobileCombatPanel,
} from './mobile-combat-panel.mjs'
import { battleCapabilities } from './battle-phase.mjs'
import { createMobileSceneRenderer } from './mobile-scene-renderer.mjs'
import { mountMobilePlayfield } from './mobile-playfield.mjs'

import { createMobileMountState } from './mobile-mount-state.mjs'
import { createMobileBattleDisplay } from './mobile-battle-display.mjs'
import { createMobileGameViews } from './mobile-game-views.mjs'
import { createMobileMenus } from './mobile-menus.mjs'
import { createMobileSession } from './mobile-session.mjs'
import {
  createMobileEngineControls,
  createMobileNativeInput,
} from './mobile-engine-controls.mjs'

function mount() {
  const mounted = mountMobileParts({
    command: (...args) => command(...args),
    pointer: (...args) => pointer(...args),
    refresh: () => update(model.engine, true),
    pressBuilding: (buildingId) => newBuilding.pressCard(buildingId),
    toggleBattleView,
    lobbyChanged: (next) => update(next || model.engine, true),
  })
  const {
    shell,
    scenery,
    battleResult,
    battleControls,
    battlePanelView,
    dialogPresentation,
    updateCalendar,
    weeklyRecruits,
    home,
  } = mounted
  const { root, sheet, body, sheetMount, rootSize } = shell
  const { parts, surfaces, sceneLabels, battleViewControl, sceneSize, panels } =
    scenery
  const { toast } = parts
  const { scene } = surfaces
  const {
    navigation: nav,
    battlePanel,
    battleSelection,
    menu,
    battlePanelMount,
    teamMount,
    overviewMount,
    toastMount,
  } = panels
  const model = createMobileMountState()
  const engine = createMobileEngineControls({
    root,
    model,
    home,
    highlightBuilding: (buildingId) => portraitTown.highlight(buildingId),
    beginTransition: (previousMode) => heroTransition.begin(previousMode),
    currentSheet: () => mobileSheet.currentKind(),
    closeSheet,
    renderBattlePanel: () => renderBattlePanel(),
    renderControls: controls,
    notify: (message) => notify(message),
  })
  const { heroMove, newBuilding, command, combatOrders } = engine
  const { effectiveBattle } = combatOrders
  const input = createMobileNativeInput({
    root,
    toast,
    toastMount,
    model,
    currentSheet: () => mobileSheet.currentKind(),
    refreshCombatOrders: combatOrders.update,
  })
  const { touches, mapPan, notify } = input
  const pointer = input.mobilePointer.send
  const battleDisplay = createMobileBattleDisplay({
    root,
    rootSize,
    scene,
    model,
    viewControl: battleViewControl,
    teamMount,
    sendOrder,
    command,
    effectiveBattle,
    sheetOpen: () => !!mobileSheet.currentKind(),
    selectPoint: selectBattlePoint,
    resetGestures,
    renderPanel: () => renderBattlePanel(),
    renderControls: controls,
  })
  const { director, frameDetail, cameraView, dualBattle, syncBattleView } =
    battleDisplay
  const { verticalActive } = cameraView
  const artwork = createMobileArtwork()
  const { asset, portraitSource, portrait } = artwork
  const combatPanel = createMobileCombatPanel({
    root,
    navigation: nav,
    panel: battlePanel,
    selection: battleSelection,
    panelMount: battlePanelMount,
    panelView: battlePanelView,
    landscape: () => rootSize.width > rootSize.height,
    current: () => model.engine,
    effective: effectiveBattle,
    selected: () => model.selectedPoint,
    select: (point) => {
      model.selectedPoint = point
    },
    focus: (point) => {
      model.focus = point
    },
    moving: () => model.battleMove,
    clearMovement: () => {
      model.battleMove = false
    },
    pointer,
    pendingAuto: combatOrders.pendingAuto,
    pendingSpell: combatOrders.pendingSpell,
    refreshControls: controls,
  })
  const { render: renderBattlePanel, syncSelection: syncBattleSelection } =
    combatPanel
  const showBattleInspection = createMobileBattleInspection({
    body,
    current: () => model.engine,
    portraitSource,
    openSheet,
  })
  const views = createMobileGameViews({
    root,
    menu,
    scene,
    asset,
    portrait,
    portraitSource,
    command,
    pointer,
    current: () => model.engine,
    controls,
    notify,
    resetView: () => resetView(),
    openBuildings: (townId, name, unitId) =>
      townBuildings.open({ id: townId, name, unitId }),
  })
  const {
    townServices,
    creatureView,
    spellbook,
    mageGuild,
    campaignSetup,
    troopActions,
    armyUpgrades,
    heroEquipment,
    mithrilEnhancements,
    tavern,
    nativeFort,
    portraitTown,
  } = views
  const sceneRenderer = createMobileSceneRenderer({
    ...surfaces,
    root,
    overviewMount,
    size: sceneSize,
    frameDetail,
    director,
    cameraView,
    dualBattle,
    town: portraitTown,
    current: () => model.engine,
    effectiveBattle,
    camera: () => model.battleCamera,
    setCamera: (point) => {
      model.battleCamera = point
    },
    focus: () => model.focus,
    zoom: () => model.zoom,
    landscape: () => rootSize.width > rootSize.height,
    still: battleDisplay.reducedMotion,
    townWhole: () => model.townWhole,
    townPortraitEnabled: () => model.townPortraitEnabled,
    selected: () => model.selectedPoint,
    isMoving: () => model.battleMove,
    syncBattleView,
  })
  const menus = createMobileMenus({
    mounted,
    model,
    engine,
    combatPanel,
    views,
    artwork,
    release: import.meta.url,
    currentSheet: () => mobileSheet.currentKind(),
    controls,
    syncScene,
    notify,
  })
  const { heroExchange, onlineLogin, onlineLobby, marketplace, recruitment } =
    menus

  function controls() {
    menus.updateControls()
  }

  const session = createMobileSession({
    mounted,
    model,
    engine,
    battleDisplay,
    combatPanel,
    views,
    menus,
    artwork,
    currentSheet: () => mobileSheet.currentKind(),
    openSheet,
    closeSheet,
    syncScene,
    controls,
    notify,
    showBattleInspection,
    armySheet: () => armySheet,
    recruitmentBatch: () => recruitmentBatch,
  })
  const { townBuildings, heroTransition } = session

  function update(next, refresh = false) {
    session.update(next, refresh)
  }

  function syncScene() {
    const needed =
      root.dataset.uiLoading === 'true' ||
      !['menu', 'lobby', 'load', 'campaign'].includes(model.engine.mode)
    if (!needed && sceneMount.mounted) {
      resetGestures()
      sceneSize.release(scene)
      sceneRenderer.clearLayout()
    }
    sceneMount.toggle(needed)
  }
  function resetGestures() {
    touches.cancel()
    battleControls.cancel()
    mapPan.cancel()
    gestures.release()
    model.selectedPoint = null
    sceneRenderer.reset()
  }
  function toggleBattleView() {
    battleDisplay.toggleBattleView()
  }
  // The shared modal boundary owns background isolation and restores the
  // original inert state before focus returns to the revealed game panel.
  // Let the touch release finish before the revealed creature cards accept focus.
  const mobileSheet = connectMobileSheet({
    root,
    sheet,
    body,
    mount: sheetMount,
    getMode: () => model.engine.mode,
    cancelConstruction: () => townBuildings.cancel(),
    forgetArmy: () => armySheet.forget(),
    resetGestures,
    closeWeeklyRecruits: () => {
      command(orderCodes.showWeeklyRecruits, 0)
      updateCalendar(model.engine)
    },
    focusHallUnit: (unitId) => creatureView.focusHallUnit(unitId),
  })

  function closeSheet() {
    mobileSheet.close()
  }

  function openSheet(kind, title) {
    mobileSheet.open(kind, title)
  }
  const recruitmentBatch = createRecruitmentBatch({
    root,
    body,
    getState: () => model.engine,
    openSheet,
    closeSheet,
    command,
    pictureOf: (unit) => portraitSource(unit) ?? '',
  })

  const armySheet = createArmySheet({
    sheet,
    body,
    getState: () => model.engine,
    openSheet,
    canInspect: () => !heroTransition.pending,
    send: command,
    notify,
    portrait,
    onUpgradeAll: (armyId) => armyUpgrades.show(armyId),
    onManage: (army, slot) => troopActions.show(army, slot),
  })
  recruitment.bindInputs()
  combatPanel.bind()
  const resetView = () => {
    model.zoom = 1
    model.focus = null
    resetGestures()
  }
  const fightButtons = mobileBattleButtons({
    model,
    director,
    orders: combatOrders,
    picker: combatPanel,
    pointer,
    command,
    notify,
    closeSheet,
    choosePoint: selectBattlePoint,
    showInspection: () => showBattleInspection(),
    refreshControls: controls,
  })
  bindMobileButtons({
    root,
    body,
    navigation: nav,
    current: () => model.engine,
    command,
    notify,
    battle: fightButtons,
    sheet: mobileSheet,
    recruitment,
    weeklyRecruits,
    heroEquipment,
    lobby: onlineLobby,
    openArmy: () => armySheet.open(),
    openTownBuildings: () => void townBuildings.open(),
    openMarketplace: () => marketplace.showMobile(),
    openHeroExchange: () => heroExchange.showMobile(),
    openCommander: () => dialogPresentation.show(),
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
      model.zoom = limitZoom(model.zoom * 1.25)
    },
    zoomOut: () => {
      model.zoom = limitZoom(model.zoom / 1.25)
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
  root.addEventListener('goonk-open-army', () => {
    command(orderCodes.closeHero)
    armySheet.open()
  })

  window.addEventListener('goonk-battle-click-preference', () => {
    if (model.engine.mode === 'battle') {
      model.selectedPoint = null
      controls()
      renderBattlePanel()
    }
  })
  window.addEventListener('goonk-map-click-preference', () => {
    heroMove.forget()
    if (model.engine.mode === 'map') model.selectedPoint = null
  })
  const selectPointInBattle = createMobileBattleSelection({
    current: () => model.engine,
    capabilities: () => battleCapabilities(effectiveBattle()),
    getPrevious: () => (model.battleMove ? model.selectedPoint : null),
    setSelection: (point) => {
      model.selectedPoint = point
    },
    setMoving: (moving) => {
      model.battleMove = moving
    },
    spellPending: () => !!combatOrders.pendingSpell(),
    vertical: verticalActive,
    confirm: (point) => director.confirm(model.engine, point),
    pointer,
    command,
    notify,
    renderPanel: renderBattlePanel,
    renderControls: controls,
  })

  function selectBattlePoint(point) {
    selectPointInBattle(point)
  }

  const gestures = mountMobilePlayfield({
    shell,
    scenery,
    model,
    renderer: sceneRenderer,
    battleDisplay,
    engine,
    input,
    layers: {
      overlayViews: [
        spellbook,
        mageGuild,
        marketplace,
        onlineLogin,
        onlineLobby,
      ],
      beforeBattle: [campaignSetup, heroEquipment, heroExchange, creatureView],
      afterBattle: [
        battleResult,
        dialogPresentation,
        tavern,
        townServices,
        nativeFort,
      ],
      waitsForTransition: () => heroTransition.frame(),
    },
    resetGestures,
    syncBattleSelection,
    renderControls: controls,
    selectBattlePoint,
  })

  window.goonkAssetsReady?.then(() => {
    const image = (window.goonkAssetURLs || []).find((entry) =>
      entry.path.endsWith('/goonk/town.png'),
    )
    if (image) menu.style.setProperty('--welcome-image', `url("${image.url}")`)
  })
  const sceneMount = createPanelMount(scene, root)
  sceneMount.show()
  controls()
  window.dispatchEvent(new Event('goonk-mobile-mounted'))
}
registerMobileMount(
  mount,
  new URL('./h3-theme/commander/magic.svg', import.meta.url).href,
)
