import { bindMobileGameInteraction } from './mobile-game-interaction.mjs'
import { createMobileMenus } from './mobile-menus.mjs'
import { mountMobileOverlays } from './mobile-overlays.mjs'
import { mountMobilePlayfield } from './mobile-playfield.mjs'
import { createMobileSession } from './mobile-session.mjs'
import { createPanelMount } from './ui/material-components.mjs'

import type { MobilePlayfieldOptions } from './mobile-playfield.types.mjs'
import type {
  MobileRuntime,
  MobileRuntimeCallbacks,
  MobileRuntimeCore,
  MobileRuntimeRendering,
  MobileRuntimeViews,
} from './mobile-runtime.types.mjs'

const BACKDROP_PATH = '/goonk/town.png'
const WELCOME_IMAGE = '--welcome-image'

function bindGameInteraction(
  core: MobileRuntimeCore,
  rendering: MobileRuntimeRendering,
  callbacks: MobileRuntimeCallbacks,
  viewsRuntime: Omit<MobileRuntimeViews, 'interaction'>,
): MobileRuntimeViews['interaction'] {
  const { mounted, model, engine, input } = core
  const { battleDisplay, combatPanel, views, showBattleInspection } = rendering
  const { menus, session, overlays } = viewsRuntime
  const { resetGestures, controls } = callbacks

  return bindMobileGameInteraction({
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
    showInspection: showBattleInspection,
  })
}

function mountMobileViews(
  core: MobileRuntimeCore,
  rendering: MobileRuntimeRendering,
  callbacks: MobileRuntimeCallbacks,
  release: string,
): MobileRuntimeViews {
  const { mounted, model, engine, input } = core
  const { battleDisplay, artwork, combatPanel, showBattleInspection, views } =
    rendering
  const {
    currentSheet,
    controls,
    syncScene,
    openSheet,
    closeSheet,
    resetGestures,
  } = callbacks
  const { notify } = input
  const menus = createMobileMenus({
    mounted,
    model,
    engine,
    combatPanel,
    views,
    artwork,
    release,
    currentSheet,
    controls,
    syncScene,
    notify,
  })

  const armySheet: Parameters<
    typeof createMobileSession
  >[0]['armySheet'] = () => overlays.armySheet

  const recruitmentBatch: Parameters<
    typeof createMobileSession
  >[0]['recruitmentBatch'] = () => overlays.recruitmentBatch

  const session = createMobileSession({
    mounted,
    model,
    engine,
    battleDisplay,
    combatPanel,
    views,
    menus,
    artwork,
    currentSheet,
    openSheet,
    closeSheet,
    syncScene,
    controls,
    notify,
    showBattleInspection,
    armySheet,
    recruitmentBatch,
  })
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
  const interaction = bindGameInteraction(core, rendering, callbacks, {
    menus,
    session,
    overlays,
  })

  return { menus, session, overlays, interaction }
}

function sceneLayers(
  mounted: MobileRuntimeCore['mounted'],
  game: MobileRuntimeRendering['views'],
  viewRuntime: MobileRuntimeViews,
): MobilePlayfieldOptions['layers'] {
  const { menus, session } = viewRuntime
  const { marketplace, onlineLogin, onlineLobby, heroExchange } = menus
  const { battleResult, dialogPresentation } = mounted
  const overlayViews = [
    game.spellbook,
    game.mageGuild,
    marketplace,
    onlineLogin,
    onlineLobby,
  ]
  const beforeBattle = [
    game.campaignSetup,
    game.heroEquipment,
    heroExchange,
    game.creatureView,
  ]
  const afterBattle = [
    battleResult,
    dialogPresentation,
    game.tavern,
    game.townServices,
    game.nativeFort,
  ]
  const waitsForTransition = session.heroTransition.frame

  return { overlayViews, beforeBattle, afterBattle, waitsForTransition }
}

function prepareWelcomeImage(menu: HTMLElement): void {
  function showWelcomeImage(): void {
    const assets = window.goonkAssetURLs || []
    const image = assets.find((entry) => entry.path.endsWith(BACKDROP_PATH))
    if (image) {
      menu.style.setProperty(WELCOME_IMAGE, `url("${image.url}")`)
    }
  }

  void window.goonkAssetsReady?.then(showWelcomeImage)
}

export function mountMobileRuntime(
  core: MobileRuntimeCore,
  rendering: MobileRuntimeRendering,
  callbacks: MobileRuntimeCallbacks,
  release: string,
): MobileRuntime {
  const { mounted, model, engine, input } = core
  const { shell, scenery } = mounted
  const { renderer, battleDisplay, views, combatPanel } = rendering
  const viewRuntime = mountMobileViews(core, rendering, callbacks, release)
  const layers = sceneLayers(mounted, views, viewRuntime)
  const playfield = mountMobilePlayfield({
    shell,
    scenery,
    model,
    renderer,
    battleDisplay,
    engine,
    input,
    layers,
    resetGestures: callbacks.resetGestures,
    syncBattleSelection: combatPanel.syncSelection,
    renderControls: callbacks.controls,
    selectBattlePoint: callbacks.selectBattlePoint,
  })
  prepareWelcomeImage(scenery.panels.menu)
  const sceneMount = createPanelMount(scenery.surfaces.scene, shell.root)

  return { core, rendering, playfield, sceneMount, ...viewRuntime }
}
