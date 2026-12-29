import { sendOrder } from './engine/engine-gate.mjs'
import { escapeUI as escape } from './ui/primitives.mjs'
import { createPanelMount } from './ui/material-components.mjs'
import { setClickHandler } from './ui/material-components.mjs'
import { registerMobileMount } from './mobile-shell-mount.mjs'
import { mountMobileParts } from './mobile-mount-parts.mjs'
import { translate } from './i18n.mjs'
import { createMobileArtwork } from './mobile-artwork.mjs'
import { bindMobileGameInteraction } from './mobile-game-interaction.mjs'
import { mountMobileOverlays } from './mobile-overlays.mjs'
import {
  createMobileBattleInspection,
  createMobileCombatPanel,
} from './mobile-combat-panel.mjs'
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
    home,
  } = mounted
  const { root, body, rootSize } = shell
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
    resetView: () => interaction.resetView(),
    openBuildings: (townId, name, unitId) =>
      townBuildings.open({ id: townId, name, unitId }),
  })
  const {
    townServices,
    creatureView,
    spellbook,
    mageGuild,
    campaignSetup,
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
  const { heroExchange, onlineLogin, onlineLobby, marketplace } = menus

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
  const overlays = mountMobileOverlays({
    mounted,
    model,
    engine,
    views,
    menus,
    combatPanel,
    session,
    artwork,
    resetGestures,
    notify,
  })
  const { sheet: mobileSheet, recruitmentBatch, armySheet } = overlays

  function closeSheet() {
    mobileSheet.close()
  }

  function openSheet(kind, title) {
    mobileSheet.open(kind, title)
  }

  const interaction = bindMobileGameInteraction({
    mounted,
    model,
    engine,
    input,
    battleDisplay,
    combatPanel,
    session,
    views,
    menus,
    overlays,
    resetGestures,
    controls,
    showInspection: () => showBattleInspection(),
  })

  function selectBattlePoint(point) {
    interaction.selectBattlePoint(point)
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
