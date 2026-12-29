import { protectBattleControls } from './battle-controls.mjs'
import { createBattlePanel } from './battle-panel.mjs'
import { createBattleResult } from './battle-result.mjs'
import { closestTarget } from './closest-target.mjs'
import { createDialogPresentation } from './dialog-presentation.mjs'
import { createGameCalendar } from './game-calendar.mjs'
import { createHomeScreen } from './home-screen.mjs'
import { createLobbySetup } from './lobby-setup.mjs'
import { createMobileBattleViewControl } from './mobile-battle-view.mjs'
import { createCanvasSizer } from './mobile-render.mjs'
import {
  mobileSceneSurfaces,
  mobileShellControls,
  mountMobilePanels,
  mountMobileShell,
} from './mobile-shell-mount.mjs'
import { enableFullscreenOnPlay } from './mobile-viewport.mjs'
import { required } from './required-value.mjs'
import { createSceneControls } from './scene-controls.mjs'
import { createSceneLabels } from './scene-labels.mjs'
import { createWeeklyRecruits } from './weekly-recruits.mjs'

import type {
  MobileMountPartCallbacks,
  MountedMobileParts,
  MountedMobileScenery,
} from './mobile-mount-parts.types.mjs'
import type { MobileShellMount } from './mobile-shell-mount.types.mjs'

function mountMobileScenery(
  shell: MobileShellMount,
  toggleBattleView: () => void,
): MountedMobileScenery {
  const { root, rootSize, townZoom } = shell
  const parts = mobileShellControls(root)
  const { resources, battleTeamActions, toast, centerButton, castleButton } =
    parts
  const battleViewControl = createMobileBattleViewControl(
    battleTeamActions,
    toggleBattleView,
  )
  const sceneControls = createSceneControls({ root, rootSize })
  const surfaces = mobileSceneSurfaces(root)
  const { overview } = surfaces
  const sceneLabels = createSceneLabels({
    center: centerButton,
    castle: castleButton,
    overview,
    townZoom,
  })
  sceneLabels.labelTownZoom(true)
  const sceneSize = createCanvasSizer()
  const panels = mountMobilePanels({
    root,
    resources,
    battleTeamActions,
    overview,
    townZoom,
    toast,
  })

  return {
    parts,
    surfaces,
    sceneControls,
    sceneLabels,
    battleViewControl,
    sceneSize,
    panels,
  }
}

export function mountMobileParts(
  callbacks: MobileMountPartCallbacks,
): MountedMobileParts {
  const shell = mountMobileShell()
  const { root, body } = shell
  const { command, pointer, refresh } = callbacks

  function pressBuilding(event: Event): void {
    const card = closestTarget<HTMLElement>(event, '[data-town-building]')
    callbacks.pressBuilding(Number(card?.dataset.townBuilding))
  }

  root.addEventListener('click', pressBuilding, { capture: true })
  const battleResult = createBattleResult({ root, command })

  const commandDialog: Parameters<
    typeof createDialogPresentation
  >[0]['command'] = (action, value) => command(action, value ?? 0)

  const dialogPresentation = createDialogPresentation({
    root,
    command: commandDialog,
    pointer,
    refresh,
  })
  enableFullscreenOnPlay()
  const updateCalendar = createGameCalendar(root)
  const scenery = mountMobileScenery(shell, callbacks.toggleBattleView)
  const { panels, parts, surfaces } = scenery
  const weeklyRecruits = createWeeklyRecruits(body)
  const play = required(root.querySelector('.mobile-play'), 'mobile play area')
  const home = createHomeScreen({ menu: panels.menu, play, send: command })
  home.update('menu')
  const lobbySetup = createLobbySetup({
    root,
    menu: panels.menu,
    send: command,
    onChange: callbacks.lobbyChanged,
  })
  const battleControls = protectBattleControls(root)
  const battlePanelView = createBattlePanel({
    panel: panels.battlePanel,
    team: parts.battleTeamActions,
    scene: surfaces.scene,
    selection: panels.battleSelection,
    subtitle: panels.unitSubtitle,
    subtitleMount: panels.unitSubMount,
    stats: panels.unitStats,
    statsMount: panels.unitStatsMount,
  })

  return {
    shell,
    scenery,
    battleResult,
    battleControls,
    battlePanelView,
    dialogPresentation,
    updateCalendar,
    weeklyRecruits,
    home,
    lobbySetup,
  }
}
