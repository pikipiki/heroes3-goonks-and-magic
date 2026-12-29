import {
  creaturePreviews,
  forgetBattlePictures,
} from './engine/engine-pictures.mjs'
import { panMap, sendOrder } from './engine/engine-gate.mjs'
import { bindMobileViewportLifecycle } from './mobile-viewport-lifecycle.mjs'
import {
  createMobileStateGate,
  requestMobileDisplay,
  watchMobileEngine,
  watchMobileNotice,
} from './mobile-engine-events.mjs'
import { createConstructionWait, createHeroMoveWait } from './screen-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { escapeUI as escape } from './ui/primitives.mjs'
import { createSceneControls } from './scene-controls.mjs'
import { createPanelMount } from './ui/material-components.mjs'
import { createLoadingState } from './loading-state.mjs'
import { setClickHandler } from './ui/material-components.mjs'
import {
  mobileSceneSurfaces,
  mobileShellControls,
  mountMobilePanels,
  mountMobileShell,
  registerMobileMount,
} from './mobile-shell-mount.mjs'
import { createBattlePanel } from './battle-panel.mjs'
import { createCaveBuilder } from './cave-builder.mjs'
import { connectMobileSceneInput } from './mobile-scene-input.mjs'
import { createDetailCamera, limitZoom } from './scene-camera.mjs'
import { createBattleResult } from './battle-result.mjs'
import { resetVerticalBattle } from './battle-vertical.mjs'
import { connectMobileSheet } from './mobile-sheet.mjs'
import { createTownServices } from './town-services.mjs'
import { createDialogPresentation } from './dialog-presentation.mjs'
import { deleteSoloAutosave } from './runtime-scheduling.mjs'
import { createOnlineLogin } from './online-login.mjs'
import { createOnlineLobby } from './online-lobby.mjs'
import { createMarketplace } from './marketplace.mjs'
import {
  createHeroTransition,
  creaturePreviewsReady,
} from './hero-transition.mjs'
import { createCampaignCatalogue } from './campaign-catalogue.mjs'
import { createCampaignSetup } from './campaign-setup.mjs'
import { createTroopActions } from './troop-actions.mjs'
import { createArmyUpgrades } from './army-upgrades.mjs'
import { createHeroEquipment } from './hero-equipment.mjs'
import { createMithrilEnhancements } from './mithril-enhancements.mjs'
import { createHeroExchange } from './hero-exchange.mjs'
import { watchHeroMovement } from './hero-movement.mjs'
import { createNewBuilding } from './new-building.mjs'
import { addReleaseStyles } from './release-styles.mjs'
import { createSceneLabels } from './scene-labels.mjs'
import { createMenuLaunch } from './menu-launch.mjs'
import { createHomeScreen } from './home-screen.mjs'
import { createSavedGames } from './saved-games.mjs'
import { createLobbySetup } from './lobby-setup.mjs'
import { getLanguage, translate } from './i18n.mjs'
import {
  bindMobilePortraitFallback,
  createMobileArtwork,
} from './mobile-artwork.mjs'
import { createMobileSpellbook } from './spellbook.mjs'
import { createMageGuild } from './mage-guild.mjs'
import { createActionFeedback } from './action-feedback.mjs'
import { createArmySheet } from './army-sheet.mjs'
import {
  bindMobileButtons,
  mobileBattleButtons,
} from './mobile-button-bindings.mjs'
import { createGameCalendar } from './game-calendar.mjs'
import { createWeeklyRecruits } from './weekly-recruits.mjs'
import { createRecruitmentBatch } from './recruitment-batch.mjs'
import { createCanvasSizer } from './mobile-render.mjs'
import { createNativeFort } from './town-recruitment.mjs'
import { protectBattleControls } from './battle-controls.mjs'
import { createBattleDirector } from './battle-director.mjs'
import { createMobileBattleViewControl } from './mobile-battle-view.mjs'
import { createMobileBattleCamera } from './mobile-battle-camera.mjs'
import { createMobileBattleSelection } from './mobile-battle-selection.mjs'
import { createMobilePointer } from './mobile-pointer.mjs'
import { createMobileOrders } from './mobile-orders.mjs'
import { createMobileChrome } from './mobile-chrome.mjs'
import { createMobileNavigation } from './mobile-navigation.mjs'
import { createMobileCombatOrders } from './mobile-combat-orders.mjs'
import {
  createMobileBattleInspection,
  createMobileCombatPanel,
} from './mobile-combat-panel.mjs'
import { createMobileRecruitment } from './mobile-recruitment.mjs'
import { createMobileStateUpdate } from './mobile-state-update.mjs'
import {
  createMobileFinishUpdate,
  createMobileViewUpdate,
} from './mobile-screen-presentations.mjs'
import { createMobileSceneActions } from './mobile-scene-actions.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { createBattleDualView } from './battle-dual-view.mjs'
import { createCreaturePresentation } from './creature-presentation.mjs'
import { connectOverviewControls } from './map-overview-controls.mjs'
import { createMapPan, enableFullscreenOnPlay } from './mobile-viewport.mjs'
import { createMobileTavern } from './mobile-tavern.mjs'
import { createTownPortrait } from './town-portrait.mjs'
import { createTownBuildingMenu } from './town-building-menu.mjs'
import { battleCapabilities } from './battle-phase.mjs'
import { protectTouchClicks } from './mobile-press.mjs'
import { nativeBattleClose } from './battle-scene.mjs'
import { createMobileSceneRenderer } from './mobile-scene-renderer.mjs'
import { startMobileSceneFrames } from './mobile-scene-frame.mjs'

import { createMobileMountState } from './mobile-mount-state.mjs'

function mount() {
  // One safe-area frame contains every absolute page and the shared controls.
  const { root, sheet, body, sheetMount, rootSize, viewportAnchor, townZoom } =
    mountMobileShell()
  root.addEventListener(
    'click',
    (event) => {
      newBuilding.pressCard(
        Number(
          event.target.closest('[data-town-building]')?.dataset.townBuilding,
        ),
      )
    },
    { capture: true },
  )
  const battleResult = createBattleResult({
    root,
    command: (...args) => command(...args),
  })
  const dialogPresentation = createDialogPresentation({
    root,
    command: (...args) => command(...args),
    pointer: (...args) => pointer(...args),
    refresh: () => update(model.engine, true),
  })
  enableFullscreenOnPlay()
  const updateCalendar = createGameCalendar(root)
  const {
    resources,
    amountBox,
    toast,
    battleTeamActions,
    centerButton,
    castleButton,
    screenTitle,
    sceneHint,
  } = mobileShellControls(root)
  const battleViewControl = createMobileBattleViewControl(
    battleTeamActions,
    toggleBattleView,
  )
  const sceneControls = createSceneControls({ root, rootSize })
  const surfaces = mobileSceneSurfaces(root)
  const { original, scene, context: ctx, overview } = surfaces
  const sceneLabels = createSceneLabels({
    center: centerButton,
    castle: castleButton,
    overview,
    townZoom,
  })
  sceneLabels.labelTownZoom(true)
  const sceneSize = createCanvasSizer()
  const {
    navigation: nav,
    battlePanel,
    battleSelection,
    menu,
    unitSubtitle: unitSub,
    unitStats,
    unitSubMount,
    unitStatsMount,
    battlePanelMount,
    resourcesMount,
    teamMount,
    overviewMount,
    townZoomMount,
    toastMount,
    menuMount,
    navMount,
  } = mountMobilePanels({
    root,
    resources,
    battleTeamActions,
    overview,
    townZoom,
    toast,
  })
  const weeklyRecruits = createWeeklyRecruits(body)
  const home = createHomeScreen({
    menu,
    play: root.querySelector('.mobile-play'),
    send: (...args) => command(...args),
  })
  home.update('menu')
  const lobbySetup = createLobbySetup({
    root,
    menu,
    send: (...args) => command(...args),
    onChange: (next) => update(next || model.engine, true),
  })
  const battleControls = protectBattleControls(root)
  const battlePanelView = createBattlePanel({
    panel: battlePanel,
    team: battleTeamActions,
    scene,
    selection: battleSelection,
    subtitle: unitSub,
    subtitleMount: unitSubMount,
    stats: unitStats,
    statsMount: unitStatsMount,
  })
  const model = createMobileMountState()
  const feedback = createActionFeedback(root)
  const loadingState = createLoadingState(root)
  const launch = createMenuLaunch({
    onChange: (value) => {
      if (value?.failed) feedback.clear()
      home.showLaunch(value)
    },
  })
  setInterval(() => {
    if (!document.hidden) launch.tick()
  }, 500)
  const heroMove = createHeroMoveWait(),
    construction = createConstructionWait()
  const newBuilding = createNewBuilding((buildingId) =>
    portraitTown.highlight(buildingId),
  )
  const command = createMobileOrders({
    current: () => model.engine,
    construction,
    forgetBuilding: () => newBuilding.forget(),
    launch,
    feedback,
    beginTransition: (previousMode) => heroTransition.begin(previousMode),
    sendOrder,
  })
  const combatOrders = createMobileCombatOrders({
    current: () => model.engine,
    command,
    clearSelection: () => {
      model.selectedPoint = null
    },
    clearBattleMove: () => {
      model.battleMove = false
    },
    sheetOpen: () => !!mobileSheet.currentKind(),
    closeSheet,
    refresh: () => {
      renderBattlePanel()
      controls()
    },
    notify: (message) => notify(message),
  })
  const { effectiveBattle } = combatOrders
  let noticeEnd = Infinity
  const mobilePointer = createMobilePointer()
  const pointer = mobilePointer.send
  setInterval(() => {
    combatOrders.update()
    if (Date.now() >= noticeEnd) toastMount.hide()
    mobilePointer.expire()
  }, 250)
  const touches = protectTouchClicks(root, {
    context: () =>
      model.engine.mode +
      ':' +
      mobileSheet.currentKind() +
      ':' +
      model.engine.heroId +
      ':' +
      model.engine.activeStack,
  })
  const mapPan = createMapPan(panMap)
  const notify = (text, duration = 2800) => {
    toastMount.show()
    toast.textContent = text
    noticeEnd = Date.now() + duration
  }
  watchMobileNotice((text) => notify(text, Infinity))
  const director = createBattleDirector(),
    cameraMotion = matchMedia('(prefers-reduced-motion: reduce)')

  const frameDetail = createDetailCamera()
  const cameraView = createMobileBattleCamera({
    root,
    rootSize,
    scene,
    getMode: () => model.engine.mode,
    sendOrder,
  })
  const {
    verticalActive,
    orientedView: orientedBattleView,
    syncVertical,
  } = cameraView
  const dualBattle = createBattleDualView({
    root,
    scene,
    getState: effectiveBattle,
    getView: () => (verticalActive() ? 'vertical' : orientedBattleView()),
    onFocus: (point, unit) => {
      if (mobileSheet.currentKind()) return
      const target = unit ? { x: unit.x, y: unit.y } : point
      selectBattlePoint(target)
      if (!dualBattle.active) {
        const frame = model.selectedPoint || target
        director.explore(frame)
        model.focus = frame
        model.battleCamera = { ...frame }
      }
    },
  })
  const { asset, portraitSource, portrait } = createMobileArtwork()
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
  const townServices = createTownServices({ root, command })
  const caveBuilder = createCaveBuilder({ root, command })
  const creatureView = createCreaturePresentation({
    root,
    command,
    pointer,
    openBuildings: (townId, name, unitId) =>
      townBuildings.open({ id: townId, name, unitId }),
  })
  const spellbook = createMobileSpellbook({ root, command })
  const mageGuild = createMageGuild({
    root,
    command,
    pointer,
    asset,
    resetView: () => {
      model.zoom = 1
      model.focus = null
      resetGestures()
    },
  })
  const campaignCatalogue = createCampaignCatalogue(menu, command),
    savedGames = createSavedGames({
      root,
      menu,
      send: command,
      deleteAutosave: () => deleteSoloAutosave(window.Module),
    })
  const campaignSetup = createCampaignSetup({ root, command })
  const troopActions = createTroopActions({
    root,
    command,
    onLeave: (slot) => heroEquipment.showDeployment(slot),
  })
  const armyUpgrades = createArmyUpgrades({
    root,
    command,
    portraitSource: (unit) => portraitSource(unit),
  })
  const heroEquipment = createHeroEquipment({
    root,
    command,
    onUpgradeAll: (armyId) => armyUpgrades.show(armyId),
    onViewChange: () => controls(),
    portrait: (unit) => portrait(unit),
    portraitSource: (unit) => portraitSource(unit),
    notify,
    onManage: (army, slot) => troopActions.show(army, slot),
  })
  const mithrilEnhancements = createMithrilEnhancements({ root, command })
  const tavern = createMobileTavern({ root, command, pointer })
  const nativeFort = createNativeFort({
    root,
    getState: () => model.engine,
    pointer,
  })
  const portraitTown = createTownPortrait({
    root,
    scene,
    asset,
    command,
    getState: () => model.engine,
  })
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
    still: () => cameraMotion.matches,
    townWhole: () => model.townWhole,
    townPortraitEnabled: () => model.townPortraitEnabled,
    selected: () => model.selectedPoint,
    isMoving: () => model.battleMove,
    syncBattleView,
  })
  const heroExchange = createHeroExchange({
    root,
    command,
    refresh: controls,
    portrait,
  })
  bindMobilePortraitFallback(root)
  const paintHeroMovement = watchHeroMovement(nav)
  const onlineLogin = createOnlineLogin(root, command)
  const onlineLobby = createOnlineLobby(
    root,
    command,
    () => controls(),
    (message) => notify(message),
  )
  // Keep late-loaded styles on the same release as this module.
  addReleaseStyles(import.meta.url, [
    'mobile-review',
    'mobile-refinement',
    'mobile-followup',
    'mobile-compact',
    'recruitment-view',
  ])
  const updateControls = createMobileNavigation({
    root,
    navigation: nav,
    rootSize,
    sceneControls,
    current: () => model.engine,
    effectiveBattle,
    selected: () => model.selectedPoint,
    targetPicker: combatPanel.active,
    battleTab: combatPanel.targetTab,
    previewTarget: combatPanel.previewTarget,
    actionView: (wording) => ({
      state: model.engine,
      capabilities: battleCapabilities(effectiveBattle()),
      selectedPoint: model.selectedPoint,
      spellPending: !!combatOrders.pendingSpell(),
      wording,
      onlineLobby,
      classicMarket: marketplace.classic,
      classicExchange: heroExchange.classic,
      classicDialog: dialogPresentation.classic,
    }),
    closePresentation: () => command(orderCodes.closeCreature),
    paintFeedback: () => feedback.paint(),
    paintHeroMovement,
  })

  function controls() {
    updateControls()
  }

  const marketplace = createMarketplace({ root, command, refresh: controls })
  const holdsState = createMobileStateGate({
    root,
    lobby: lobbySetup,
    loading: loadingState,
    feedback,
    launch,
    exchange: heroExchange,
    notify,
    syncScene,
  })

  const recruitment = createMobileRecruitment({
    root,
    amountBox,
    command,
    current: () => model.engine,
    notify,
  })

  const updateShell = createMobileChrome({
    root,
    title: screenTitle,
    resources,
    menu,
    resourcesMount,
    navigationMount: navMount,
    menuMount,
    sceneControls,
    current: () => model.engine,
    recruitsOpen: () => mobileSheet.currentKind() === 'weekly-recruits',
    updateCalendar,
    home,
    lobby: lobbySetup,
    savedGames,
    campaignCatalogue,
  })

  function enterScreen() {
    combatPanel.clearPicker()
    const mode = model.engine.mode
    if (mode === 'battle') {
      if (!model.battleSession) {
        resetVerticalBattle()
        cameraView.prepareBattle()
        forgetBattlePictures()
        command(orderCodes.endBattleOpening)
        model.battleCamera = null
        cameraView.resetView()
      }
      model.battleSession = true
    }
    if (mode === 'town') model.townWhole = true
    model.selectedPoint = null
    model.zoom = 1
    model.focus = null
    if (mobileSheet.currentKind()) closeSheet()
  }

  function followActor() {
    model.selectedPoint = null
    model.battleMove = false
    const actor = battleGuidance(model.engine).actor
    if (actor) {
      model.focus = model.engine.focus || actor
      model.battleCamera = { ...model.focus }
    }
  }

  const updateViews = createMobileViewUpdate({
    current: () => model.engine,
    currentSheet: () => mobileSheet.currentKind(),
    beforeInspection: [
      battleResult,
      dialogPresentation,
      tavern,
      townServices,
      caveBuilder,
    ],
    afterInspection: [
      creatureView,
      spellbook,
      mageGuild,
      heroEquipment,
      troopActions,
      armyUpgrades,
      mithrilEnhancements,
      heroExchange,
      campaignSetup,
      marketplace,
      onlineLogin,
      onlineLobby,
    ],
    showInspection: showBattleInspection,
    shouldRestoreArmy: () => model.detailReturn === 'army',
    restoreArmy: () => {
      model.detailReturn = ''
      armySheet.open()
    },
  })
  const finishUpdate = createMobileFinishUpdate({
    root,
    sceneHint,
    overviewMount,
    townZoomMount,
    sceneLabels,
    current: () => model.engine,
    updateRecruitAmount: recruitment.updateAmount,
    syncBattleView,
    renderBattlePanel,
    landscape: () => rootSize.width >= rootSize.height,
    townPortraitEnabled: () => model.townPortraitEnabled,
    townWhole: () => model.townWhole,
    refreshRecruitmentBatch: () => recruitmentBatch.update(model.engine),
    refreshControls: controls,
    currentSheet: () => mobileSheet.currentKind(),
    followArmy: (changedTurn) => armySheet.follow(changedTurn),
    updateTownBuildings: () => townBuildings.update(model.engine),
    updateWeeklyRecruits: () => weeklyRecruits.update(model.engine),
    openBuildingMenu: () => void townBuildings.open(),
    newBuilding,
    construction,
    showConstructedTown: () => {
      model.townWhole = true
      model.townPortraitEnabled = true
      model.focus = null
    },
    closeSheet,
    notify,
  })

  const updateMobileState = createMobileStateUpdate({
    current: () => model.engine,
    accept: (next) => {
      model.engine = next
    },
    hold: holdsState,
    endBattleSession: () => {
      model.battleSession = false
    },
    settleRecruitment: recruitment.settle,
    heroMove,
    clearSelection: () => {
      model.selectedPoint = null
    },
    clearBattleMove: () => {
      model.battleMove = false
    },
    command,
    refreshBattleOrders: combatOrders.update,
    publish: (next) => {
      root.dataset.mode = next.mode
      window.goonkMobileState = next
    },
    updateShell,
    // Keep the army sheet on screen until the creature presentation is ready.
    restoreArmyAfterDetail: () => {
      model.detailReturn = 'army'
    },
    currentSheet: () => mobileSheet.currentKind(),
    enterScreen,
    followActor,
    syncScene,
    updateViews,
    finish: finishUpdate,
  })

  function update(next, refresh = false) {
    updateMobileState(next, refresh)
  }

  const townBuildings = createTownBuildingMenu({
    body,
    getState: () => model.engine,
    asset,
    canOpen: (route) =>
      model.engine.mode === (route ? 'fort' : 'town') &&
      !mobileSheet.currentKind(),
    openSheet,
    closeSheet,
    command,
    notify,
  })
  const heroTransition = createHeroTransition(update, {
    ready: (next) =>
      portraitTown.prepare(next, model.townPortraitEnabled) &&
      creaturePreviewsReady(next, creaturePreviews().rects),
  })
  watchMobileEngine({
    currentMode: () => model.engine.mode,
    warmTown: (next) => townBuildings.warm(next),
    cancelTown: (leaveGame) => townBuildings.cancel(leaveGame),
    receiveState: (next, previousMode) =>
      heroTransition.receive(next, previousMode),
  })
  requestMobileDisplay()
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
  function syncBattleView() {
    syncVertical()
    dualBattle.sync()
    teamMount.toggle(model.engine.mode === 'battle')
    const orientedView = orientedBattleView()
    if (root.dataset.battleCamera !== orientedView)
      root.dataset.battleCamera = orientedView
    if (model.engine.mode !== 'battle') {
      battleViewControl.sync()
      return
    }
    battleViewControl.sync({
      portrait: rootSize.width < rootSize.height,
      vertical: verticalActive(),
      view: cameraView.getView(),
      width: scene.clientWidth,
      height: scene.clientHeight,
      language: getLanguage(),
    })
  }
  function toggleBattleView() {
    const chosen = model.selectedPoint
    cameraView.toggleView()
    resetGestures()
    model.selectedPoint = chosen
    syncBattleView()
    renderBattlePanel()
    controls()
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

  const sceneActions = createMobileSceneActions({
    current: () => model.engine,
    getLayout: sceneRenderer.getLayout,
    getVertical: () => (verticalActive() ? cameraView.getGeometry() : null),
    getFocus: () => model.focus,
    getSelected: () => model.selectedPoint,
    select: (point) => {
      model.selectedPoint = point
    },
    focus: (point) => {
      model.focus = point
    },
    exploreBattle: (point) => {
      model.battleCamera = { ...point }
      director.explore(point)
    },
    townWhole: () => model.townWhole,
    dualBattle: () => dualBattle.active,
    closeBattle: () =>
      nativeBattleClose(
        scene.clientWidth,
        scene.clientHeight,
        orientedBattleView(),
      ),
    panMap: (right, down) => mapPan.add(right, down),
    battleTap: selectBattlePoint,
    building: newBuilding,
    heroMove,
    pointer: mobilePointer,
    command,
  })
  const gestures = connectMobileSceneInput({
    scene,
    getPaintedGeometry: sceneRenderer.getPaintedGeometry,
    isPainted: sceneRenderer.isPainted,
    verticalActive,
    paintPortrait: sceneRenderer.paintPortrait,
    inBattle: () => model.engine.mode === 'battle',
    blocksBattleTouch: () =>
      model.engine.mode === 'battle' &&
      dualBattle.active &&
      model.engine.battleCamera?.active,
    onPinch: (distance, previous) => {
      model.zoom = limitZoom((model.zoom * distance) / previous)
    },
    onDrag: sceneActions.drag,
    onTap: sceneActions.tapScene,
    onLost: resetGestures,
  })
  connectOverviewControls({
    overview,
    getState: () => model.engine,
    getLayout: sceneRenderer.getLayout,
    onCenter: (point) => {
      mapPan.cancel()
      model.focus = null
      model.selectedPoint = null
      pointer(point, 5)
    },
    onInspect: (point) => pointer(point, 2),
    onTownFocus: (point) => {
      model.townWhole = false
      model.focus = point
    },
  })
  startMobileSceneFrames({
    root,
    scene,
    original,
    context: ctx,
    size: sceneSize,
    overlayViews: [spellbook, mageGuild, marketplace, onlineLogin, onlineLobby],
    beforeBattle: [campaignSetup, heroEquipment, heroExchange, creatureView],
    afterBattle: [
      battleResult,
      dialogPresentation,
      tavern,
      townServices,
      nativeFort,
    ],
    waitsForTransition: () => heroTransition.frame(),
    getWindowToken: () => model.engine.windowToken,
    inBattle: () => model.engine.mode === 'battle',
    updateBattleTracking: () => {
      const tracking = director.frame(model.engine, model.selectedPoint)
      syncVertical()
      dualBattle.sync()
      return tracking
    },
    releaseScene: sceneRenderer.release,
    portraitTown: sceneRenderer.paintTown,
    labelCenter: () => sceneLabels.labelCenter(model.engine),
    verticalBattle: verticalActive,
    portraitBattle: sceneRenderer.paintPortraitFrame,
    clearLayout: sceneRenderer.clearLayout,
    fitLayout: sceneRenderer.fitLayout,
    paintOverview: sceneRenderer.paintOverview,
    setPaintedGeometry: sceneRenderer.setPaintedGeometry,
    paintBattle: sceneRenderer.paintBattle,
  })
  function captureBattleSelection() {
    if (model.engine.mode === 'battle') syncBattleSelection()

    return model.engine.mode === 'battle' ? model.selectedPoint : null
  }

  function restoreBattleSelection(selected) {
    model.selectedPoint = selected
    model.focus =
      model.engine.mode === 'battle' ? selected || model.battleCamera : null
  }

  function cancelViewportTouch() {
    touches.cancel()
  }

  function recoverViewportScene() {
    viewportAnchor.update()
    sceneSize.release(scene)
  }

  bindMobileViewportLifecycle({
    root,
    topBar: root.querySelector('.mobile-top'),
    scene,
    battlePanel,
    rootSize,
    resetGestures,
    cancelTouches: cancelViewportTouch,
    recoverScene: recoverViewportScene,
    renderControls: controls,
    captureBattleSelection,
    restoreBattleSelection,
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
