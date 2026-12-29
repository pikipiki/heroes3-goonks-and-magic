import { battleCapabilities } from './battle-phase.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createHeroExchange } from './hero-exchange.mjs'
import { watchHeroMovement } from './hero-movement.mjs'
import { createMarketplace } from './marketplace.mjs'
import { bindMobilePortraitFallback } from './mobile-artwork.mjs'
import { createMobileChrome } from './mobile-chrome.mjs'
import { createMobileStateGate } from './mobile-engine-events.mjs'
import { createMobileNavigation } from './mobile-navigation.mjs'
import { createMobileRecruitment } from './mobile-recruitment.mjs'
import { createOnlineLobby } from './online-lobby.mjs'
import { createOnlineLogin } from './online-login.mjs'
import { addReleaseStyles } from './release-styles.mjs'

import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type {
  MobileAuxiliaryViews,
  MobileMenuOptions,
  MobileMenus,
} from './mobile-menus.types.mjs'
import type { SceneActionsView } from './scene-actions.mjs'

const RELEASE_STYLES = [
  'mobile-review',
  'mobile-refinement',
  'mobile-followup',
  'mobile-compact',
  'recruitment-view',
]

function createAuxiliaryViews(
  options: MobileMenuOptions,
): MobileAuxiliaryViews {
  const { mounted, engine, artwork, controls, notify, release } = options
  const { root } = mounted.shell
  const { navigation } = mounted.scenery.panels
  const { command } = engine
  const heroExchange = createHeroExchange({
    root,
    command,
    refresh: controls,
    portrait: artwork.portrait,
  })
  bindMobilePortraitFallback(root)
  const paintHeroMovement = watchHeroMovement(navigation)
  const onlineLogin = createOnlineLogin(root, command)
  const onlineLobby = createOnlineLobby(root, command, controls, notify)
  addReleaseStyles(release, RELEASE_STYLES)

  return { heroExchange, onlineLogin, onlineLobby, paintHeroMovement }
}

function createMenuChrome(options: MobileMenuOptions): () => void {
  const { mounted, views, model } = options
  const { root } = mounted.shell
  const { parts, panels, sceneControls } = mounted.scenery
  const { home, lobbySetup, updateCalendar } = mounted

  const currentMobileChrome: Parameters<
    typeof createMobileChrome
  >[0]['current'] = () => model.engine

  const recruitsOpen: Parameters<
    typeof createMobileChrome
  >[0]['recruitsOpen'] = () => options.currentSheet() === 'weekly-recruits'

  return createMobileChrome({
    root,
    title: parts.screenTitle,
    resources: parts.resources,
    menu: panels.menu,
    resourcesMount: panels.resourcesMount,
    navigationMount: panels.navMount,
    menuMount: panels.menuMount,
    sceneControls,
    current: currentMobileChrome,
    recruitsOpen,
    updateCalendar,
    home,
    lobby: lobbySetup,
    savedGames: views.savedGames,
    campaignCatalogue: views.campaignCatalogue,
  })
}

export function createMobileMenus(options: MobileMenuOptions): MobileMenus {
  const { mounted, model, engine, combatPanel, notify, controls, syncScene } =
    options
  const { root } = mounted.shell
  const { parts, panels } = mounted.scenery
  const { command, feedback, loadingState, launch, combatOrders } = engine
  const auxiliary = createAuxiliaryViews(options)
  const { heroExchange, onlineLobby, paintHeroMovement } = auxiliary

  const selected: Parameters<
    typeof createMobileNavigation
  >[0]['selected'] = () => model.selectedPoint

  const updateControls = createMobileNavigation({
    root,
    navigation: panels.navigation,
    rootSize: mounted.shell.rootSize,
    sceneControls: mounted.scenery.sceneControls,
    current,
    effectiveBattle: combatOrders.effectiveBattle,
    selected,
    targetPicker: combatPanel.active,
    battleTab: combatPanel.targetTab,
    previewTarget: combatPanel.previewTarget,
    actionView,
    closePresentation,
    paintFeedback: feedback.paint,
    paintHeroMovement,
  })
  const marketplace = createMarketplace({ root, command, refresh: controls })
  const holdsState = createMobileStateGate({
    root,
    lobby: mounted.lobbySetup,
    loading: loadingState,
    feedback,
    launch,
    exchange: heroExchange,
    notify,
    syncScene,
  })
  const recruitment = createMobileRecruitment({
    root,
    amountBox: parts.amountBox,
    command,
    current,
    notify,
  })

  const updateShell = createMenuChrome(options)

  function current(): MobileEngineState {
    return model.engine
  }

  function closePresentation(): void {
    command(orderCodes.closeCreature)
  }

  function actionView(wording: SceneActionsView['wording']): SceneActionsView {
    const capabilities = battleCapabilities(combatOrders.effectiveBattle())
    const spellPending = Boolean(combatOrders.pendingSpell())
    const classicMarket = marketplace.classic
    const classicExchange = heroExchange.classic
    const classicDialog = mounted.dialogPresentation.classic
    const { engine: state, selectedPoint } = model

    return {
      state,
      capabilities,
      selectedPoint,
      spellPending,
      wording,
      onlineLobby,
      classicMarket,
      classicExchange,
      classicDialog,
    }
  }

  return {
    ...auxiliary,
    marketplace,
    holdsState,
    recruitment,
    updateShell,
    updateControls,
  }
}
