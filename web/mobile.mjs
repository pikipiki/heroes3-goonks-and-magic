import {
  battlePictures,
  battleSpriteBounds,
  creaturePreviews,
  forgetBattlePictures,
  shownWindowToken,
} from './engine/engine-pictures.mjs'
import {
  enableDisplay,
  panMap,
  sendOrder,
  sendPointer,
} from './engine/engine-gate.mjs'
import { sceneRegion } from './scene-region.mjs'
import {
  sceneHint as describeScene,
  sceneTitle,
  turnCountdown,
} from './scene-texts.mjs'
import { connectWakeRecovery } from './wake-recovery.mjs'
import { watchState } from './engine/engine-state.mjs'
import {
  createConstructionWait,
  createHeroMoveWait,
  createRecruitmentWait,
  finishedBuilding,
  troopCount,
} from './screen-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { checkBattleState } from './engine/state-check.mjs'
import { escapeUI as escape } from './ui/primitives.mjs'
import { createRootSize } from './root-size.mjs'
import { createSceneControls } from './scene-controls.mjs'
import { paintEnemyLosses } from './ui/battle-losses.mjs'
import { createPanelMount, createUIElement } from './ui/material-components.mjs'
import { createLoadingState } from './loading-state.mjs'
import {
  useNavigation,
  placeMithrilAction,
  useKingdomChrome,
  renderMarkup,
  setClickHandler,
} from './ui/material-components.mjs'
import { clearRenderedNodes } from './ui/render.mjs'
import { readMessage, showRecruitAmountSummary } from './ui/mui-runtime.mjs'
import { createBattlePanel } from './battle-panel.mjs'
import { isSelectedUnit } from './battle-shown-unit.mjs'
import { chooseTarget, targetPickerMarkup } from './battle-target-picker.mjs'
import { warmTownActionIcons } from './town-action-icons.mjs'
import {
  canInspectBattle,
  inspectionUnits,
  battleInspectionMarkup,
} from './battle-inspection.mjs'
import { mapTwoClicks } from './map-click-preferences.mjs'
import { createCaveBuilder } from './cave-builder.mjs'
import { defaultBattleView, battleOneClick } from './battle-preferences.mjs'
import { chooseBattlePoint } from './battle-point-choice.mjs'
import { connectSceneGestures } from './scene-gestures.mjs'
import {
  createDetailCamera,
  followTarget,
  limitZoom,
  mapZoom,
} from './scene-camera.mjs'
import { paintBattleMarks, paintBattlePreviews } from './battle-marks.mjs'
import {
  paintMapPicture,
  paintScene,
  paintTownPicture,
} from './scene-overview.mjs'
import { createBattleResult } from './battle-result.mjs'
import { sceneActionMarkup, wordingFor } from './scene-action.mjs'
import { sceneActionsMarkup } from './scene-actions.mjs'
import { paintVerticalBattle, resetVerticalBattle } from './battle-vertical.mjs'
import {
  standardizeBackButtons,
  normalizeReturnControls,
} from './back-buttons.mjs'
import { createTownServices } from './town-services.mjs'
import { createDialogPresentation } from './dialog-presentation.mjs'
import { deleteSoloAutosave } from './runtime-scheduling.mjs'
import { createOnlineLogin } from './online-login.mjs'
import { createOnlineLobby } from './online-lobby.mjs'
import { createMarketplace } from './marketplace.mjs'
import {
  createHeroTransition,
  opensMobileWindow,
  creaturePreviewsReady,
} from './hero-transition.mjs'
import { hasHDCreaturePortrait } from './goonk-hd-portraits.mjs'
import { createBattleAutocombat } from './battle-autocombat.mjs'
import { createCampaignCatalogue } from './campaign-catalogue.mjs'
import { createCampaignSetup } from './campaign-setup.mjs'
import { createTroopActions } from './troop-actions.mjs'
import { createArmyUpgrades } from './army-upgrades.mjs'
import { createHeroEquipment } from './hero-equipment.mjs'
import { createMithrilEnhancements } from './mithril-enhancements.mjs'
import { createHeroExchange } from './hero-exchange.mjs'
import { createSpellTargetingRecovery } from './spell-targeting.mjs'
import { watchHeroMovement } from './hero-movement.mjs'
import { createNewBuilding } from './new-building.mjs'
import { addReleaseStyles } from './release-styles.mjs'
import { createSceneLabels } from './scene-labels.mjs'
import { createMenuLaunch } from './menu-launch.mjs'
import { createHomeScreen } from './home-screen.mjs'
import { createSavedGames } from './saved-games.mjs'
import { touchGeometry } from './touch-geometry.mjs'
import { createLobbySetup } from './lobby-setup.mjs'
import { getLanguage, translate } from './i18n.mjs'
import {
  creaturePortrait,
  createCreaturePortraitArtworkNode,
  createCreaturePortraitNode,
  paintCreaturePortraits,
} from './creature-portraits.mjs'
import { createMobileSpellbook } from './spellbook.mjs'
import { createMageGuild } from './mage-guild.mjs'
import { createActionFeedback } from './action-feedback.mjs'
import { createArmySheet } from './army-sheet.mjs'
import { connectButtonPresses } from './button-presses.mjs'
import { battlePresses, inspectStackPress } from './battle-presses.mjs'
import { townPresses } from './town-presses.mjs'
import { mapPresses } from './map-presses.mjs'
import { exchangeOrders } from './engine/army-orders.mjs'
import {
  gameOrders,
  mapOrders,
  onlineOrders,
  windowOrders,
} from './engine/game-orders.mjs'
import {
  creatureOrders,
  marketOrders,
  recruitmentOrders,
} from './engine/town-orders.mjs'
import { createGameCalendar } from './game-calendar.mjs'
import { createWeeklyRecruits } from './weekly-recruits.mjs'
import { describeRecruitAmountSummary } from './recruitment-summary.mjs'
import { createRecruitmentBatch } from './recruitment-batch.mjs'
import { createCanvasSizer } from './mobile-render.mjs'
import { createNativeFort } from './town-recruitment.mjs'
import { protectBattleControls } from './battle-controls.mjs'
import { createBattleDirector } from './battle-director.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { createBattleDualView } from './battle-dual-view.mjs'
import { createCreaturePresentation } from './creature-presentation.mjs'
import { connectOverviewControls } from './map-overview-controls.mjs'
import {
  anchorMobileViewport,
  coalesceViewportResize,
  createMapPan,
  enableFullscreenOnPlay,
  editingViewport,
} from './mobile-viewport.mjs'
import { createMobileTavern } from './mobile-tavern.mjs'
import { renderResources } from './resources.mjs'
import { createTownPortrait, supportsTownPortrait } from './town-portrait.mjs'
import { createTownBuildingMenu } from './town-building-menu.mjs'
import { battleCapabilities } from './battle-phase.mjs'
import { bindPress, protectTouchClicks } from './mobile-press.mjs'
import {
  fitNativeBattle,
  nativeBattleClose,
  battleFocus,
} from './battle-scene.mjs'
import { installAutosave } from './autosave.mjs'
import { fitRegion, fitTown, scenePoint, mapDrag } from './mobile-layout.mjs'
import { isMobileLayout } from './mobile-render.mjs'
isMobileLayout()
// Decode the magic-book shortcut while the game starts, before the town opens.
const spellShortcut = new Image()
spellShortcut.src = new URL(
  './h3-theme/commander/magic.svg',
  import.meta.url,
).href
spellShortcut.decode?.().catch(() => {})
function mount() {
  installAutosave()
  void warmTownActionIcons()
  if (!window.goonkMobileActive) return
  document.documentElement.classList.add('goonk-mobile')
  const root = document.createElement('section')
  root.id = 'mobile-app'
  root.dataset.mode = 'menu'
  root.setAttribute('aria-label', 'Heroes Goonk tactile')
  renderMarkup(
    root,
    `<header class="mobile-top"><span class="mobile-brand">GOONK</span><div class="mobile-title">Préparation de l’aventure</div><div class="mobile-resources"></div><div class="battle-team-actions" role="group" aria-label="Commandes de l’équipe"><button data-ui="battle-auto" aria-pressed="false" aria-label="Activer l’autocombat">▶</button><button data-ui="battle-retreat">Retraite</button></div><button class="hero-mobile-switch" data-ui="hero-mobile">Vue mobile</button></header><main class="mobile-play"><canvas id="mobile-scene" aria-label="Scène de jeu tactile"></canvas><div class="scene-tools"><button data-ui="zoom-out" aria-label="Dézoomer">−</button><button data-ui="zoom-in" aria-label="Zoomer">+</button><button data-ui="center" class="map-center" aria-label="Recentrer sur le héros">◎ Héros</button><button data-ui="center-town" class="map-castle" aria-label="Recentrer sur le château">♜ Château</button></div><section class="mobile-recruit-amount"><label><span data-recruit-quantity-label>Quantité</span><input id="recruit-number" aria-label="Quantité à recruter" type="number" min="0" step="1"></label><input id="recruit-range" aria-label="Ajuster le recrutement" type="range" min="0" step="1"><p class="recruit-summary"></p></section><canvas id="mobile-overview" width="192" height="130" aria-label="Vue d’ensemble du champ de bataille"></canvas><p class="scene-hint" aria-live="polite"></p><div class="mobile-menu"></div></main><section class="battle-panel"><div class="battle-panel-card"><button type="button" class="battle-unit-inspect" data-ui="battle-inspect-current" aria-label="Creature details"><canvas id="battle-creature-detail" width="128" height="128" aria-label="Créature sélectionnée"></canvas><span aria-hidden="true">ⓘ</span></button><div class="battle-unit-info"><h2 class="battle-turn"></h2><div class="battle-unit-sub"></div></div><div class="battle-unit-stats"></div></div><p class="battle-selection" aria-live="polite"></p></section><nav class="mobile-nav" aria-label="Actions du jeu"></nav><section class="mobile-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><header class="sheet-head"><h2 id="sheet-title"></h2><button data-ui="close-sheet" aria-label="Fermer le panneau">✕</button></header><div class="sheet-body"></div></section><div class="toast-mobile" role="status"></div>`,
  )
  document.body.append(root)
  const sheet = root.querySelector('.mobile-sheet'),
    body = sheet.querySelector('.sheet-body'),
    sheetMount = createPanelMount(sheet, root)
  standardizeBackButtons()
  const rootSize = createRootSize(root)
  // One safe-area frame contains every absolute page and the shared controls.
  const viewportFrame = document.createElement('div')
  viewportFrame.id = 'mobile-viewport'
  root.before(viewportFrame)
  viewportFrame.append(root)
  const viewportAnchor = anchorMobileViewport(viewportFrame)
  const townZoom = createUIElement('button')
  townZoom.className = 'town-zoom-control'
  townZoom.dataset.ui = 'town-view'
  root.querySelector('.mobile-play').append(townZoom)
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
    refresh: () => update(state, true),
  })
  enableFullscreenOnPlay()
  const updateCalendar = createGameCalendar(root)
  const mountPanel = (selector) =>
    createPanelMount(root.querySelector(selector), root)
  const resources = root.querySelector('.mobile-resources'),
    amountBox = root.querySelector('.mobile-recruit-amount'),
    toast = root.querySelector('.toast-mobile'),
    battleTeamActions = root.querySelector('.battle-team-actions')
  const centerButton = root.querySelector('.map-center'),
    castleButton = root.querySelector('.map-castle'),
    screenTitle = root.querySelector('.mobile-title'),
    sceneHint = root.querySelector('.scene-hint')
  const sceneControls = createSceneControls({ root, rootSize })
  const original = document.querySelector('#canvas'),
    scene = root.querySelector('#mobile-scene'),
    ctx = scene.getContext('2d'),
    overview = root.querySelector('#mobile-overview'),
    overviewCtx = overview.getContext('2d')
  const sceneLabels = createSceneLabels({
    center: centerButton,
    castle: castleButton,
    overview,
    townZoom,
  })
  sceneLabels.labelTownZoom(true)
  const sceneSize = createCanvasSizer()
  const nav = root.querySelector('.mobile-nav'),
    battlePanel = root.querySelector('.battle-panel'),
    battleSelection = battlePanel.querySelector('.battle-selection'),
    menu = root.querySelector('.mobile-menu'),
    unitSub = root.querySelector('.battle-unit-sub'),
    unitStats = root.querySelector('.battle-unit-stats')
  const unitSubMount = mountPanel('.battle-unit-sub'),
    unitStatsMount = mountPanel('.battle-unit-stats'),
    battlePanelMount = mountPanel('.battle-panel'),
    resourcesMount = mountPanel('.mobile-resources'),
    teamMount = mountPanel('.battle-team-actions'),
    overviewMount = mountPanel('#mobile-overview'),
    townZoomMount = createPanelMount(townZoom, root),
    toastMount = mountPanel('.toast-mobile'),
    menuMount = mountPanel('.mobile-menu'),
    navMount = mountPanel('.mobile-nav')
  menuMount.show()
  navMount.show()
  const syncBattleSelection = () => {
    const landscape = rootSize.width > rootSize.height
    if (landscape) {
      if (!battleSelection.isConnected) battlePanel.append(battleSelection)
    } else if (battleSelection.isConnected) battleSelection.remove()
  }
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
    onChange: (next) => update(next || state, true),
  })
  const battleControls = protectBattleControls(root)
  let pendingAuto = null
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
  let navHTML = '',
    state = { mode: 'menu' },
    mode = '',
    zoom = 1,
    focus = null,
    layout,
    paintedGeometry = null,
    selectedPoint = null,
    sheetKind = '',
    previousFocus,
    townArmy = [],
    battleTab = 'enemies',
    battleTargetPicker = false,
    battleMove = false,
    battleView = 'whole',
    battleCamera = null,
    townWhole = false,
    townPortraitEnabled = true,
    detailReturn = ''
  const effectiveBattle = () =>
    pendingAuto === true ? { ...state, autoCombat: true } : state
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
  const recruitment = createRecruitmentWait(),
    heroMove = createHeroMoveWait(),
    construction = createConstructionWait()
  const newBuilding = createNewBuilding((buildingId) =>
    portraitTown.highlight(buildingId),
  )
  const command = (
    order,
    first = 0,
    second = 0,
    third = 0,
    fourth = 0,
    fifth = 0,
  ) => {
    if (order === orderCodes.constructBuilding && state.mode === 'town')
      construction.begin({ town: state.armyTownId, id: first })
    if (order === orderCodes.cancel && state.mode === 'town')
      newBuilding.forget()
    launch.begin(order, state.mode)
    feedback.begin(order, state)
    if (opensMobileWindow(order, first)) heroTransition.begin(state.mode)
    sendOrder(order, first, second, third, fourth, fifth)
  }
  const autocombat = createBattleAutocombat({
    command,
    onChange: (value) => {
      pendingAuto = value
      renderBattlePanel()
      controls()
    },
    onError: (message) => notify(message),
  })
  const battleStance = (action) => {
    if (
      !battleCapabilities(effectiveBattle()).combatReady ||
      !Number.isInteger(state.activeStack) ||
      (action === orderCodes.waitInBattle && state.canWait === false)
    )
      return
    selectedPoint = null
    command(action, state.activeStack, state.round)
  }
  const spellRecovery = createSpellTargetingRecovery({
    command: (action, value = 0) => {
      if (action === orderCodes.setAutoCombat)
        autocombat.request(state, !!value)
      else if (
        action === orderCodes.waitInBattle ||
        action === orderCodes.defendInBattle
      )
        battleStance(action)
      else command(action, value)
    },
    onChange: () => {
      renderBattlePanel()
      controls()
    },
    onError: (message) => notify(message),
  })
  let noticeEnd = Infinity
  setInterval(() => {
    spellRecovery.update(state)
    autocombat.update(state)
    if (Date.now() >= noticeEnd) toastMount.hide()
    if (heldPopup && Date.now() >= heldPopup.end) {
      const { point } = heldPopup
      heldPopup = null
      if (point === openPopup) pointer(point, 3)
    }
  }, 250)
  const cancelSpell = (action = null, value = 0) => {
    selectedPoint = null
    battleMove = false
    if (sheetKind) closeSheet()
    return spellRecovery.request(state, action, value)
  }
  const popupDuration = 1700
  let openPopup = null,
    heldPopup = null
  const pointer = (point, action = 0) => {
    if (action === 2 && openPopup) sendPointer(openPopup, 3)
    if (action === 2) openPopup = point
    if (action === 3) openPopup = null
    sendPointer(point, action)
  }
  const touches = protectTouchClicks(root, {
    context: () =>
      state.mode +
      ':' +
      sheetKind +
      ':' +
      state.heroId +
      ':' +
      state.activeStack,
  })
  const mapPan = createMapPan(panMap)
  const notify = (text, duration = 2800) => {
    toastMount.show()
    toast.textContent = text
    noticeEnd = Date.now() + duration
  }
  window.addEventListener('goonk-notice', (event) => {
    notify(event.detail, Infinity)
  })
  const director = createBattleDirector(),
    cameraMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let battleSession = false
  const frameDetail = createDetailCamera()
  let portraitVertical = false,
    verticalCommand = false,
    verticalGeometry = null
  const verticalActive = () =>
    state.mode === 'battle' &&
    rootSize.width < rootSize.height &&
    portraitVertical
  const orientedBattleView = () =>
    rootSize.width < rootSize.height ? 'whole' : battleView
  const syncVertical = () => {
    const active = verticalActive()
    if (active !== verticalCommand) {
      verticalCommand = active
      sendOrder(orderCodes.setVerticalBattle, active ? 1 : 0, 0)
    }
    if (root.dataset.verticalBattle !== String(active))
      root.dataset.verticalBattle = String(active)
    if (!active) verticalGeometry = null
  }
  const dualBattle = createBattleDualView({
    root,
    scene,
    getState: effectiveBattle,
    getView: () => (verticalActive() ? 'vertical' : orientedBattleView()),
    onFocus: (point, unit) => {
      if (sheetKind) return
      const target = unit ? { x: unit.x, y: unit.y } : point
      selectBattlePoint(target)
      if (!dualBattle.active) {
        const frame = selectedPoint || target
        director.explore(frame)
        focus = frame
        battleCamera = { ...frame }
      }
    },
  })
  let assetEntries = null
  const assetLookup = new Map()
  const asset = (icon) => {
    if (!icon) return ''
    const entries = window.goonkAssetURLs || []
    if (entries !== assetEntries) {
      assetEntries = entries
      assetLookup.clear()
    }
    const key = icon.toLowerCase()
    if (assetLookup.has(key)) return assetLookup.get(key)
    const match =
      entries.find((entry) =>
        entry.path.toLowerCase().endsWith('/sprites2x/' + key),
      ) ||
      entries.find((entry) =>
        entry.path.toLowerCase().endsWith('/sprites/' + key),
      )
    const url = match?.url || ''
    assetLookup.set(key, url)
    return url
  }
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
      zoom = 1
      focus = null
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
  const nativeFort = createNativeFort({ root, getState: () => state, pointer })
  const portraitTown = createTownPortrait({
    root,
    scene,
    asset,
    command,
    getState: () => state,
  })
  const portraitSource = (unit) =>
    hasHDCreaturePortrait(unit) ? undefined : asset(unit?.icon)
  const portrait = (unit) => {
    const url = portraitSource(unit)
    return url
      ? `<img data-native-portrait="${Number(unit.id)}" src="${escape(url)}" alt="${escape(unit.name)}">`
      : creaturePortrait(unit)
  }
  const heroExchange = createHeroExchange({
    root,
    command,
    refresh: controls,
    portrait,
  })
  root.addEventListener(
    'error',
    (event) => {
      const image = event.target
      if (
        image.matches?.(
          'img[data-native-portrait]:not([data-react-hero-portrait])',
        )
      ) {
        const canvas = createCreaturePortraitNode({
          id: Number(image.dataset.nativePortrait),
          name: image.alt,
        })
        image.replaceWith(canvas)
      }
    },
    true,
  )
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
  const turnLimits = [0, 1, 2, 3, 5, 10]
  function controls() {
    sceneControls.update(state)
    const french = getLanguage() === 'fr'
    let html
    if (state.mode === 'battle' && battleTargetPicker) {
      const guidance = battleGuidance(effectiveBattle()),
        choice = chooseTarget(state, guidance, battleTab, selectedPoint)
      if (choice.picked && !isSelectedUnit(choice.picked, selectedPoint))
        previewBattleTarget(choice.picked)
      html = targetPickerMarkup({
        ...choice,
        guidance,
        casting: !!state.spellTargeting,
        french,
        button: (label, action) => sceneActionMarkup({ action, label }),
      })
    } else {
      html = sceneActionsMarkup(
        {
          state,
          capabilities: battleCapabilities(effectiveBattle()),
          selectedPoint,
          spellPending: !!spellRecovery.pending,
          wording: wordingFor(french),
          onlineLobby,
          classicMarket: marketplace.classic,
          classicExchange: heroExchange.classic,
          classicDialog: dialogPresentation.classic,
        },
        getLanguage(),
      )
    }
    const heroScroll = nav.querySelector('.hero-movement-list')?.scrollLeft || 0
    const layout =
      rootSize.width > rootSize.height && rootSize.height < 600
        ? 'compact'
        : 'regular'
    if (navHTML !== html || nav.dataset.uiLayout !== layout) {
      renderMarkup(nav, html, { stable: true })
      navHTML = html
      nav.dataset.uiLayout = layout
      if (battleTargetPicker) {
        for (const button of nav.querySelectorAll('.target-picker-head button'))
          button.setAttribute(
            'aria-pressed',
            String(button.dataset.ui === 'battle-' + battleTab),
          )
      }
    }
    placeMithrilAction(root)
    useNavigation(nav)
    useKingdomChrome(root)
    const presentationBack = nav.querySelector('[data-ui=presentation-back]')
    if (presentationBack && !presentationBack.dataset.directPress)
      bindPress(presentationBack, () => command(orderCodes.closeCreature))
    feedback.paint()
    const heroList = nav.querySelector('.hero-movement-list')
    if (heroList) heroList.scrollLeft = heroScroll
    paintHeroMovement()
  }
  const marketplace = createMarketplace({ root, command, refresh: controls })
  function holdsState(next, refresh) {
    const lobbyHeld = !refresh && lobbySetup.observe(next)
    if (
      loadingState.update(next, {
        starting: feedback.starting || lobbySetup.isStarting(),
      })
    ) {
      feedback.clear()
      lobbySetup.abandon()
      notify(
        getLanguage() === 'fr'
          ? 'La partie n’a pas pu démarrer. Te voilà de retour au menu. Vérifie ta connexion, puis réessaie.'
          : 'The game could not start. You are back at the menu. Check your connection, then try again.',
        10000,
      )
    }
    if (root.dataset.uiLoading === 'true') syncScene()
    if (lobbyHeld) return true
    if (feedback.starting && next.mode === 'menu') return true
    feedback.observe(next)
    launch.observe(next)

    return heroExchange.hold(next)
  }

  function settleRecruitment(next) {
    if (['town', 'fort'].includes(next.mode)) {
      const slots = next.armies?.[0]?.slots || []
      const recruited = recruitment.settle(slots)
      if (recruited)
        notify(
          'Recrutement confirmé : ' +
            recruited.order.amount +
            ' ' +
            recruited.order.name +
            ' dans la garnison',
        )
      townArmy = slots
    }
    if (next.mode === 'recruit' && state.mode === 'dialog') recruitment.forget()
  }

  function updateShell() {
    screenTitle.textContent = sceneTitle(state)
    const hasResources = renderResources(
      resources,
      state.resources,
      state.resourceTypes,
    )
    resourcesMount.toggle(hasResources)
    sceneControls.setResources(hasResources)
    sceneControls.update(state)
    root.dataset.hasResources = String(
      hasResources && !['battle', 'hero', 'hero-exchange'].includes(state.mode),
    )
    updateCalendar(state, sheetKind === 'weekly-recruits')
    const menuVisible = [
      'menu',
      'lobby',
      'load',
      'campaign',
      'connecting',
    ].includes(state.mode)
    navMount.toggle(state.mode !== 'campaign')
    if (menuVisible) menuMount.show()
    if (!menuVisible && menuMount.mounted) {
      clearRenderedNodes(menu)
      delete menu.dataset.kind
      menuMount.hide()
    }
    if (['menu', 'connecting'].includes(state.mode)) home.update(state.mode)
    if (state.mode === 'load') savedGames.update(state)
    lobbySetup.update(state)
    if (state.mode === 'campaign') campaignCatalogue.update(state)
  }

  function enterScreen() {
    battleTargetPicker = false
    delete root.dataset.targetPicker
    mode = state.mode
    if (mode === 'battle') {
      if (!battleSession) {
        resetVerticalBattle()
        portraitVertical = defaultBattleView() === 'vertical'
        forgetBattlePictures()
        command(orderCodes.endBattleOpening)
        battleCamera = null
        battleView = 'whole'
      }
      battleSession = true
    }
    if (mode === 'town') townWhole = true
    selectedPoint = null
    zoom = 1
    focus = null
    if (sheetKind) closeSheet()
  }

  function followActor() {
    selectedPoint = null
    battleMove = false
    const actor = battleGuidance(state).actor
    if (actor) {
      focus = state.focus || actor
      battleCamera = { ...focus }
    }
  }

  function updateViews() {
    battleResult.update(state)
    dialogPresentation.update(state)
    tavern.update(state)
    townServices.update(state)
    caveBuilder.update(state)
    if (sheetKind === 'battle-inspection' && state.mode === 'battle')
      showBattleInspection(true)
    creatureView.update(state)
    spellbook.update(state)
    mageGuild.update(state)
    heroEquipment.update(state)
    troopActions.update(state)
    armyUpgrades.update(state)
    mithrilEnhancements.update(state)
    heroExchange.update(state)
    campaignSetup.update(state)
    marketplace.update(state)
    onlineLogin.update(state)
    onlineLobby.update(state)
    if (detailReturn === 'army' && ['map', 'town'].includes(state.mode)) {
      detailReturn = ''
      armySheet.open()
    }
  }

  function updateRecruitAmount() {
    for (const input of amountBox.querySelectorAll('input')) {
      input.max = state.recruitMaximum || 0
      input.disabled = !(state.recruitMaximum > 0)
      if (document.activeElement !== input)
        input.value = state.recruitAmount || 0
    }
    const summary = amountBox.querySelector('.recruit-summary')
    const language = getLanguage()
    const props = {
      ...describeRecruitAmountSummary(state, language),
      totalLabel: readMessage('recruitment.total', language),
      freeLabel: readMessage('recruitment.freeTotal', language),
    }
    const signature = JSON.stringify(props)
    summary.setAttribute('aria-live', 'polite')
    if (summary._recruitSummarySignature !== signature) {
      summary._recruitSummarySignature = signature
      showRecruitAmountSummary(summary, props)
    }
  }

  function settleConstruction() {
    const constructed = construction.settle(state)
    if (constructed?.outcome === 'observed') {
      const built = finishedBuilding(state, constructed.order)
      newBuilding.show(state.armyTownId, built)
      townWhole = true
      townPortraitEnabled = true
      focus = null
      if (sheetKind === 'build') closeSheet()
      notify('New building: ' + built.name)
    }
  }

  function update(next, refresh = false) {
    if (holdsState(next, refresh)) return
    if (
      !['battle', 'dialog'].includes(next.mode) &&
      !(next.mode === 'spellbook' && next.spellbook?.inCombat) &&
      !(next.mode === 'creature' && next.creatureUnit?.inCombat)
    )
      battleSession = false
    settleRecruitment(next)
    const changedTurn = next.turn !== state.turn,
      changedActor = next.activeStack !== state.activeStack,
      changedPhase = !!next.tacticsMode !== !!state.tacticsMode
    const change = next.mode !== state.mode
    const changedSpell = !!next.spellTargeting !== !!state.spellTargeting
    state = next
    if (heroMove.settle(state)?.outcome === 'observed') {
      selectedPoint = null
      command(orderCodes.moveHero)
    }
    if (changedSpell) {
      selectedPoint = null
      battleMove = false
    }
    spellRecovery.update(state)
    autocombat.update(state)
    root.dataset.mode = state.mode
    window.goonkMobileState = state
    if (
      state.mode === 'map' &&
      !state.heroName &&
      state.heroes?.length &&
      state.turn
    )
      command(orderCodes.selectHero, 0)
    updateShell()
    // Keep the army sheet on screen until the creature presentation is ready.
    if (change && state.mode === 'creature' && sheetKind === 'army')
      detailReturn = 'army'
    if (change) enterScreen()
    if (state.mode === 'battle' && (change || changedActor || changedPhase))
      followActor()
    syncScene()
    updateViews()

    if (state.mode === 'recruit') updateRecruitAmount()
    root.dataset.battleView = 'native'
    syncBattleView()
    overviewMount.toggle(['map', 'town'].includes(state.mode))
    sceneLabels.update(state)
    renderBattlePanel()
    townZoomMount.toggle(
      state.mode === 'town' &&
        rootSize.width >= rootSize.height &&
        !(supportsTownPortrait(state) && townPortraitEnabled),
    )
    sceneLabels.labelTownZoom(townWhole)
    recruitmentBatch.update(state)
    sceneHint.textContent =
      turnCountdown(state) +
      describeScene(state, {
        language: getLanguage(),
        twoClicks: mapTwoClicks(),
      })
    controls()
    if (sheetKind === 'army') armySheet.follow(changedTurn)
    if (sheetKind === 'build') townBuildings.update(state)
    if (sheetKind === 'weekly-recruits') weeklyRecruits.update(state)
    if (state.mode === 'town') newBuilding.enterTown(state.armyTownId)
    settleConstruction()

    if (
      !refresh &&
      !newBuilding.shown &&
      state.mode === 'town' &&
      state.openTownHall
    )
      void townBuildings.open()
  }
  const townBuildings = createTownBuildingMenu({
    body,
    getState: () => state,
    asset,
    canOpen: (route) => state.mode === (route ? 'fort' : 'town') && !sheetKind,
    openSheet,
    closeSheet,
    command,
    notify,
  })
  const heroTransition = createHeroTransition(update, {
    ready: (next) =>
      portraitTown.prepare(next, townPortraitEnabled) &&
      creaturePreviewsReady(next, creaturePreviews().rects),
  })
  watchState((next) => {
    if (next.mode === 'battle') checkBattleState(next)
    if (next.mode === 'town') townBuildings.warm(next)
    else if (next.mode !== 'fort')
      townBuildings.cancel(['menu', 'lobby', 'load'].includes(next.mode))
    heroTransition.receive(next, state.mode)
  })
  const enable = () => enableDisplay(1)
  const ready = setInterval(() => {
    enable()
    if (window.goonkMobileState) clearInterval(ready)
  }, 250)
  function syncScene() {
    const needed =
      root.dataset.uiLoading === 'true' ||
      !['menu', 'lobby', 'load', 'campaign'].includes(state.mode)
    if (!needed && sceneMount.mounted) {
      resetGestures()
      sceneSize.release(scene)
      layout = null
    }
    sceneMount.toggle(needed)
  }
  function resetGestures() {
    touches.cancel()
    battleControls.cancel()
    mapPan.cancel()
    gestures.release()
    selectedPoint = null
    layout = null
    paintedGeometry = null
  }
  function paintPortraitBattle(tracking) {
    const width = scene.clientWidth,
      height = scene.clientHeight
    if (!width || !height) return false
    const pixels = sceneSize.fit(
      scene,
      width,
      height,
      Math.min(devicePixelRatio || 1, 2),
    )
    ctx.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    const pictures = battlePictures()
    const next = paintVerticalBattle(
      ctx,
      width,
      height,
      state,
      selectedPoint,
      pictures.planes,
      pictures.atlas,
      pictures.cells,
      battleSpriteBounds(),
      tracking || director.frame(state, selectedPoint),
    )
    if (!next) return false
    verticalGeometry = next
    layout = { scale: next.scale }
    paintedGeometry = touchGeometry(scene)
    overviewMount.hide()
    return true
  }
  let battleViewButton
  function syncBattleView() {
    syncVertical()
    dualBattle.sync()
    teamMount.toggle(state.mode === 'battle')
    const cameraView = orientedBattleView()
    if (root.dataset.battleCamera !== cameraView)
      root.dataset.battleCamera = cameraView
    if (state.mode !== 'battle') {
      battleViewButton?.remove()
      battleViewButton = undefined
      return
    }
    if (!battleViewButton) {
      const control = createUIElement('button')
      control.className = 'battle-view'
      control.dataset.ui = 'battle-view'
      control.setAttribute('aria-label', 'Changer la vue du combat')
      bindPress(control, () => {
        if (control === battleViewButton) toggleBattleView()
      })
      battleViewButton = control
      battleTeamActions.before(control)
    }
    const french = getLanguage() === 'fr',
      portrait = rootSize.width < rootSize.height
    const text = portrait
      ? verticalActive()
        ? french
          ? 'Vue classique'
          : 'Classic view'
        : french
          ? 'Vue verticale'
          : 'Vertical view'
      : nativeBattleClose(scene.clientWidth, scene.clientHeight, battleView)
        ? french
          ? 'Vue entière'
          : 'Full view'
        : french
          ? 'Rapprocher'
          : 'Zoom in'
    if (battleViewButton.textContent !== text)
      battleViewButton.textContent = text
    const pressed = String(portrait ? verticalActive() : battleView === 'whole')
    if (battleViewButton.getAttribute('aria-pressed') !== pressed)
      battleViewButton.setAttribute('aria-pressed', pressed)
  }
  function toggleBattleView() {
    const chosen = selectedPoint
    if (rootSize.width < rootSize.height) portraitVertical = !portraitVertical
    else
      battleView = nativeBattleClose(
        scene.clientWidth,
        scene.clientHeight,
        battleView,
      )
        ? 'whole'
        : 'close'
    resetGestures()
    selectedPoint = chosen
    syncBattleView()
    renderBattlePanel()
    controls()
  }
  function closeSheet() {
    const weekly = sheetKind === 'weekly-recruits'
    const route = sheetKind === 'build' ? townBuildings.cancel() : null
    armySheet.forget()
    sheetMount.hide()
    sheetKind = ''
    delete root.dataset.sheet
    resetGestures()
    // The shared modal boundary owns background isolation and restores the
    // original inert state before focus returns to the revealed game panel.
    normalizeReturnControls(document.body)
    clearRenderedNodes(body)
    if (weekly) {
      command(orderCodes.showWeeklyRecruits, 0)
      updateCalendar(state)
    }
    const restore = () => {
      if (sheetKind) return
      if (route && state.mode === 'fort')
        creatureView.focusHallUnit(route.unitId)
      else if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true })
    }
    // Let the touch release finish before the revealed creature cards accept focus.
    if (weekly || (route && state.mode === 'fort'))
      requestAnimationFrame(restore)
    else restore()
  }
  bindPress(sheet.querySelector('[data-ui="close-sheet"]'), closeSheet)

  function openSheet(kind, title) {
    previousFocus = document.activeElement
    resetGestures()
    sheetKind = kind
    root.dataset.sheet = kind
    sheetMount.show()
    root.querySelector('#sheet-title').textContent = title
    clearRenderedNodes(body)
    normalizeReturnControls(document.body)
    sheet.querySelector('[data-ui=close-sheet]').focus({ preventScroll: true })
  }
  const recruitmentBatch = createRecruitmentBatch({
    root,
    body,
    getState: () => state,
    openSheet,
    closeSheet,
    command,
    pictureOf: (unit) => (hasHDCreaturePortrait(unit) ? '' : asset(unit.icon)),
  })

  const armySheet = createArmySheet({
    sheet,
    body,
    getState: () => state,
    openSheet,
    canInspect: () => !heroTransition.pending,
    send: command,
    notify,
    portrait: (unit) =>
      createCreaturePortraitArtworkNode(unit, portraitSource(unit)),
    onUpgradeAll: (armyId) => armyUpgrades.show(armyId),
    onManage: (army, slot) => troopActions.show(army, slot),
  })
  for (const input of amountBox.querySelectorAll('input'))
    input.addEventListener('input', () => {
      const value = Number(input.value)
      if (
        Number.isInteger(value) &&
        value >= 0 &&
        value <= state.recruitMaximum
      ) {
        for (const other of amountBox.querySelectorAll('input'))
          if (other !== input) other.value = value
        command(orderCodes.setRecruitAmount, value)
      }
    })
  function renderBattlePanel() {
    const french = getLanguage() === 'fr',
      inBattle = state.mode === 'battle',
      visible = inBattle && !battleTargetPicker
    battlePanelMount.toggle(visible)
    if (visible) syncBattleSelection()
    if (!inBattle) {
      battlePanelView.leave(french)
      return
    }
    battlePanelView.render({
      state,
      effective: effectiveBattle(),
      selected: selectedPoint,
      moving: battleMove,
      oneClick: battleOneClick(),
      french,
      pendingAuto,
      pendingSpell: spellRecovery.pending,
    })
  }
  function previewBattleTarget(target) {
    selectedPoint = { x: target.x, y: target.y }
    focus = { x: target.x, y: target.y }
    battleMove = false
    pointer(selectedPoint, 0)
  }
  function showBattleTargets(side) {
    battleTab = state.tacticsMode ? 'allies' : side
    battleMove = false
    selectedPoint = null
    battleTargetPicker = true
    root.dataset.targetPicker = 'true'
    renderBattlePanel()
    controls()
  }
  function closeBattleTargets() {
    battleTargetPicker = false
    delete root.dataset.targetPicker
    renderBattlePanel()
    controls()
  }
  nav.addEventListener('change', (event) => {
    const select = event.target.closest('[data-target-select]')
    if (!select || !select.value) return
    const [column, row] = select.value.split(',').map(Number)
    previewBattleTarget({ x: column, y: row })
    controls()
  })
  function showBattleInspection(refresh = false) {
    if (!refresh)
      openSheet(
        'battle-inspection',
        getLanguage() === 'fr'
          ? 'Inspecter les créatures'
          : 'Inspect creatures',
      )
    const key = JSON.stringify([
      getLanguage(),
      canInspectBattle(state),
      inspectionUnits(state),
    ])
    if (body._inspectionKey !== key || !refresh) {
      body._inspectionKey = key
      renderMarkup(body, battleInspectionMarkup(state, portrait))
    }
  }
  window.addEventListener('goonk-battle-loss-preference', () => {
    if (state.mode === 'battle') renderBattlePanel()
  })
  window.addEventListener('storage', (event) => {
    if (
      event.key === 'heroes-goonk.battle-loss-estimates' &&
      state.mode === 'battle'
    )
      renderBattlePanel()
  })
  const placeTacticsUnit = (point) => {
    director.confirm(state, point)
    pointer(point, 1)
    selectedPoint = null
  }
  const resetView = () => {
    zoom = 1
    focus = null
    resetGestures()
  }
  const fightButtons = {
    getState: () => state,
    getCapabilities: () => battleCapabilities(effectiveBattle()),
    getSelected: () => selectedPoint,
    isCancellingSpell: () => !!spellRecovery.pending,
    isAutoCombatPending: () => pendingAuto !== null,
    send: command,
    notify,
    closeSheet,
    cancelSpell,
    takeStance: battleStance,
    picker: {
      show: showBattleTargets,
      close: closeBattleTargets,
      getChoice: () => nav.querySelector('[data-target-select]')?.value,
    },
    clearSelection: () => {
      selectedPoint = null
    },
    confirmSelection: (point) => {
      director.confirm(state, point)
      selectedPoint = null
      controls()
    },
    chooseTacticsPoint: (point) => {
      selectedPoint = null
      focus = point
      pointer(point, 1)
    },
    placeTacticsUnit,
    choosePoint: selectBattlePoint,
    requestAutoCombat: (enabled) => autocombat.request(state, enabled),
    showInspection: () => showBattleInspection(),
  }
  connectButtonPresses({
    root,
    data: [
      [
        'heroIndex',
        (value) => {
          selectedPoint = null
          focus = null
          resetGestures()
          mapOrders.selectHero(command, Number(value))
        },
      ],
      [
        'heroScroll',
        (value) => {
          const list = nav.querySelector('.hero-movement-list')
          list?.scrollBy({
            left: Number(value) * list.clientWidth * 0.8,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'instant'
              : 'smooth',
          })
        },
      ],
      inspectStackPress(fightButtons),
    ],
    named: [
      battlePresses(fightButtons),
      townPresses({
        getState: () => state,
        getRecruitAmount: () =>
          Number(root.querySelector('#recruit-number').value),
        send: command,
        notify,
        onRecruit: (recruit) =>
          recruitment.begin({
            ...recruit,
            before: troopCount(townArmy, recruit.id),
          }),
        onRecruitCancelled: () => recruitment.forget(),
        isSheetOpen: () => !!sheetKind,
        showWeeklyRecruits: () => {
          openSheet('weekly-recruits', 'Weekly recruits')
          recruitmentOrders.showWeekly(command, true)
          weeklyRecruits.open(state)
        },
      }),
      mapPresses({
        body,
        getState: () => state,
        send: command,
        notify,
        openSheet,
        closeSheet,
        isSheetOpen: () => !!sheetKind,
        forgetMove: () => {
          heroMove.forget()
          selectedPoint = null
        },
        resetView,
        showHeroArmy: () => heroEquipment.showArmy(),
      }),
      {
        army: () => armySheet.open(),
        build: () => void townBuildings.open(),
        'online-mobile': () => {
          onlineLobby.show()
          controls()
        },
        'online-scenario': () => onlineLobby.openScenarios(),
        'online-create': () => onlineOrders.createRoom(command),
        'online-save': () => onlineOrders.chooseSave(command),
        'online-timer': () =>
          onlineOrders.setTurnLimit(
            command,
            turnLimits[
              (turnLimits.indexOf(state.onlineTurnMinutes || 0) + 1) %
                turnLimits.length
            ],
          ),
        'online-invitation': () => command(orderCodes.joinInvitedRoom),
        'market-mobile': () => marketplace.showMobile(),
        'market-back': () => marketOrders.close(command),
        'exchange-mobile': () => heroExchange.showMobile(),
        'exchange-close': () => exchangeOrders.finish(command),
        'hero-mobile': () => heroEquipment.showMobile(),
        'hero-back': () => heroEquipment.showMobile(),
        'presentation-back': () => creatureOrders.close(command),
        'commander-mobile': () => dialogPresentation.show(),
        'close-sheet': closeSheet,
        back: () => windowOrders.cancel(command),
        accept: () => windowOrders.confirm(command),
        begin: () => gameOrders.startGame(command),
        'zoom-in': () => {
          zoom = limitZoom(zoom * 1.25)
        },
        'zoom-out': () => {
          zoom = limitZoom(zoom / 1.25)
        },
        'town-view': () => {
          townWhole = !townWhole
          focus = null
          resetGestures()
          sceneLabels.labelTownZoom(townWhole)
          controls()
        },
      },
    ],
  })
  root.addEventListener('goonk-open-army', () => {
    command(orderCodes.closeHero)
    armySheet.open()
  })

  let quickOrderUntil = 0
  window.addEventListener('goonk-battle-click-preference', () => {
    if (state.mode === 'battle') {
      selectedPoint = null
      controls()
      renderBattlePanel()
    }
  })
  window.addEventListener('goonk-map-click-preference', () => {
    heroMove.forget()
    if (state.mode === 'map') selectedPoint = null
  })
  function quickBattleOrder(point, hex, action, time) {
    quickOrderUntil = time + 600
    director.confirm(state, point)
    selectedPoint = null
    controls()
    command(orderCodes.aimSpell, action, hex)
  }
  function selectBattlePoint(point) {
    const time = Date.now()
    if (spellRecovery.pending || time < quickOrderUntil) return
    const choice = chooseBattlePoint({
      state,
      capabilities: battleCapabilities(effectiveBattle()),
      point,
      previous: battleMove ? selectedPoint : null,
      vertical: verticalActive(),
      oneClick: battleOneClick(),
    })
    if (choice.kind === 'ignored') return
    if (choice.kind === 'pressed') {
      pointer(choice.point, 1)
      return
    }
    if (choice.kind === 'refused') {
      selectedPoint = null
      notify(choice.notice)
      return
    }
    selectedPoint = choice.point
    battleMove = !!choice.moving
    if (choice.kind === 'ordered') {
      quickBattleOrder(
        choice.point,
        choice.hex,
        choice.order === 'spell' ? 3 : 4,
        time,
      )
      return
    }
    if (choice.notice) notify(choice.notice)
    if (choice.kind === 'selected') pointer(selectedPoint, 0)
    renderBattlePanel()
    controls()
  }
  function dragScene(distanceX, distanceY) {
    if (state.mode === 'map') {
      const drag = mapDrag(distanceX, distanceY, layout.scale)
      mapPan.add(drag.x, drag.y)
      return
    }
    if (state.mode === 'town' && townWhole) return
    if (
      state.mode === 'battle' &&
      (state.battleCamera?.active ||
        (!dualBattle.active &&
          !nativeBattleClose(
            scene.clientWidth,
            scene.clientHeight,
            orientedBattleView(),
          )))
    )
      return
    focus = {
      x: (focus?.x ?? layout.x + layout.w / 2) - distanceX / layout.scale,
      y: (focus?.y ?? layout.y + layout.h / 2) - distanceY / layout.scale,
    }
    if (state.mode === 'battle') {
      battleCamera = { ...focus }
      director.explore(focus)
    }
  }
  function tapMap(point) {
    if (!state.turn) return
    const twoClicks = mapTwoClicks(),
      confirm =
        twoClicks &&
        selectedPoint &&
        Math.hypot(selectedPoint.x - point.x, selectedPoint.y - point.y) < 16
    selectedPoint = point
    heroMove.forget()
    if (confirm && state.hasPath) {
      selectedPoint = null
      command(orderCodes.moveHero)
      return
    }
    if (!twoClicks || confirm) heroMove.begin({ heroId: state.heroId })
    if (!confirm) pointer(point, 4)
  }
  function tapScene(local, held) {
    const point =
      verticalActive() && verticalGeometry
        ? verticalGeometry.pick(local) || verticalGeometry.unproject(local)
        : scenePoint(local.x, local.y, layout)
    if (!point) return
    if (held) {
      if (state.mode === 'map') selectedPoint = null
      pointer(point, 2)
      heldPopup = { point, end: Date.now() + popupDuration }
      return
    }
    if (state.mode === 'battle') {
      if (!dualBattle.active) selectBattlePoint(point)
      return
    }
    if (state.mode === 'map') {
      tapMap(point)
      return
    }
    if (state.mode === 'town') newBuilding.pressScene(point)
    pointer(point, 1)
  }
  const gestures = connectSceneGestures({
    scene,
    getPaintedGeometry: () => paintedGeometry,
    isPainted: () => !!layout,
    acceptsTouch: () => {
      if (verticalActive()) paintPortraitBattle()
      return !(
        state.mode === 'battle' &&
        dualBattle.active &&
        state.battleCamera?.active
      )
    },
    canPinch: () => state.mode !== 'battle',
    canDrag: () => !verticalActive(),
    onPinch: (distance, previous) => {
      zoom = limitZoom((zoom * distance) / previous)
    },
    onDrag: dragScene,
    onTap: tapScene,
    onLost: resetGestures,
  })
  connectOverviewControls({
    overview,
    getState: () => state,
    getLayout: () => layout,
    onCenter: (point) => {
      mapPan.cancel()
      focus = null
      selectedPoint = null
      pointer(point, 5)
    },
    onInspect: (point) => pointer(point, 2),
    onTownFocus: (point) => {
      townWhole = false
      focus = point
    },
  })
  function releaseScene() {
    sceneSize.release(scene)
    layout = null
    overviewMount.hide()
  }

  function layScene(width, height, tracking) {
    const size = { width, height },
      detailed = dualBattle.active || orientedBattleView() === 'close'
    if (state.mode === 'battle') {
      battleCamera = followTarget(
        battleCamera,
        detailed || tracking.kind
          ? tracking.focus
          : battleFocus(state, focus, battleCamera),
        cameraMotion.matches,
      )
      layout = detailed
        ? frameDetail(size, battleCamera, tracking.points, cameraMotion.matches)
        : fitNativeBattle(width, height, battleCamera, orientedBattleView())
    } else if (state.mode === 'town')
      layout = fitTown(width, height, focus, townWhole)
    else {
      const region = sceneRegion(state)
      layout = fitRegion(
        width,
        height,
        region,
        state.mode === 'map'
          ? mapZoom(size, region, zoom, rootSize.width > rootSize.height)
          : zoom,
        focus,
      )
    }
  }

  function paintOverview() {
    if (state.mode === 'map') {
      overviewMount.toggle(!!state.mapOverview)
      if (overviewMount.mounted)
        paintMapPicture(overviewCtx, original, state.mapOverview, layout)
    }
    if (state.mode === 'town') {
      overviewMount.show()
      paintTownPicture(overviewCtx, original, layout)
    }
  }

  function paintBattle(tracking) {
    if (!dualBattle.active)
      paintBattleMarks(ctx, {
        state,
        effective: effectiveBattle(),
        layout,
        selected: selectedPoint,
        moving: battleMove,
        tracking,
      })
    paintEnemyLosses(ctx, effectiveBattle(), layout)
    syncBattleView()
    dualBattle.paint(original, layout, selectedPoint, tracking, battleMove)
    paintBattlePreviews(root, state, selectedPoint)
  }

  function frame() {
    requestAnimationFrame(frame)
    if (document.hidden || !original.width) return
    if (heroTransition.frame()) return
    if (
      root.dataset.uiLoading !== 'true' &&
      state.windowToken !== undefined &&
      shownWindowToken() !== undefined &&
      state.windowToken !== shownWindowToken()
    )
      return
    paintCreaturePortraits(root)
    if (
      spellbook.active ||
      mageGuild.active ||
      marketplace.active ||
      onlineLogin.active ||
      onlineLobby.active
    )
      return
    if (
      campaignSetup.paint(original) ||
      heroEquipment.paint(original) ||
      heroExchange.paint(original) ||
      creatureView.paint(original)
    ) {
      releaseScene()
      return
    }
    const tracking = director.frame(state, selectedPoint)
    syncVertical()
    dualBattle.sync()
    if (
      battleResult.paint(original) ||
      dialogPresentation.paint(original) ||
      tavern.paint(original) ||
      townServices.paint(original) ||
      nativeFort.paint(original)
    ) {
      releaseScene()
      return
    }
    const width = scene.clientWidth,
      height = scene.clientHeight
    if (!width || !height) return
    const pixels = sceneSize.fit(
      scene,
      width,
      height,
      Math.min(devicePixelRatio || 1, 2),
    )

    ctx.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    if (portraitTown.paint(ctx, width, height, state, townPortraitEnabled)) {
      layout = null
      overviewMount.hide()
      return
    }
    sceneLabels.labelCenter(state)
    if (verticalActive()) {
      if (paintPortraitBattle(tracking)) {
        syncBattleView()
        paintBattlePreviews(root, state, selectedPoint)
        return
      }
      ctx.fillStyle = '#26351b'
      ctx.fillRect(0, 0, width, height)
      layout = null
      return
    }
    layScene(width, height, tracking)
    ctx.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    ctx.clearRect(0, 0, width, height)
    paintScene(ctx, original, layout)
    paintOverview()
    paintedGeometry = touchGeometry(scene)
    if (state.mode === 'battle') paintBattle(tracking)
  }
  requestAnimationFrame(frame)
  const resize = coalesceViewportResize(
    () => ({
      width: root.clientWidth,
      height: root.clientHeight,
      sceneWidth: scene.clientWidth,
      sceneHeight: scene.clientHeight,
      top:
        Math.ceil(
          (root.querySelector('.mobile-top').getBoundingClientRect().bottom -
            root.getBoundingClientRect().top) /
            4,
        ) * 4,
    }),
    (size) => {
      if (state.mode === 'battle') syncBattleSelection()
      const selected = state.mode === 'battle' ? selectedPoint : null
      const panel = battlePanel,
        viewportKey = size.width + ':' + size.height
      if (panel._viewportKey !== viewportKey) {
        panel._viewportKey = viewportKey
        panel.scrollTop = 0
        panel.scrollLeft = 0
      }
      resetGestures()
      selectedPoint = selected
      focus = state.mode === 'battle' ? selected || battleCamera : null
      root.style.setProperty('--mobile-top-height', size.top + 'px')
    },
  )
  connectWakeRecovery({
    root,
    isTyping: () => editingViewport(window),
    onChange: resetGestures,
    onReturn: () => {
      viewportAnchor.update()
      sceneSize.release(scene)
    },
    onSettled: resize,
  })
  let lastRootLandscape = rootSize.width > rootSize.height
  const syncOrientationControls = () => {
    const land = rootSize.width > rootSize.height
    if (land !== lastRootLandscape) {
      lastRootLandscape = land
      controls()
    }
  }
  window.addEventListener('resize', () => {
    touches.cancel()
    resize()
    controls()
  })
  window.addEventListener('orientationchange', () => {
    resetGestures()
    resize()
    controls()
  })
  window.visualViewport?.addEventListener('resize', () => {
    resize()
    syncOrientationControls()
  })
  window.visualViewport?.addEventListener('scroll', resize)
  window.addEventListener('blur', resetGestures)
  const viewportObserver = new ResizeObserver(() => {
    syncOrientationControls()
    resize()
  })
  viewportObserver.observe(root)
  const topEl = root.querySelector('.mobile-top')
  if (topEl) viewportObserver.observe(topEl)
  resize()

  window.goonkAssetsReady?.then(() => {
    const image = (window.goonkAssetURLs || []).find((entry) =>
      entry.path.endsWith('/goonk/town.png'),
    )
    if (image) menu.style.setProperty('--welcome-image', `url("${image.url}")`)
  })
  const sceneMount = mountPanel('#mobile-scene')
  sceneMount.show()
  controls()
  window.dispatchEvent(new Event('goonk-mobile-mounted'))
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', mount)
else mount()
