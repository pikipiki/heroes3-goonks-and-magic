import type { BattlePoint } from './battle-state.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type {
  MobileEngineCallbacks,
  MobileRuntimeCallbacks,
  MobileViewCallbacks,
  ReadMobileRuntime,
} from './mobile-runtime.types.mjs'

const MODES_WITHOUT_SCENE = new Set(['menu', 'lobby', 'load', 'campaign'])

function hasMode(
  state: MapRequestState | null | undefined,
): state is MapRequestState & { readonly mode: string } {
  return typeof state?.mode === 'string'
}

function engineCallbacks(
  readRuntime: ReadMobileRuntime,
): MobileEngineCallbacks {
  const command: MobileEngineCallbacks['command'] = (...values) =>
    readRuntime().core.engine.command(...values)

  const pointer: MobileEngineCallbacks['pointer'] = (...values) =>
    readRuntime().core.input.mobilePointer.send(...values)

  function refresh(): void {
    const { core, session } = readRuntime()
    session.update(core.model.engine, true)
  }

  function pressBuilding(buildingId: number): void {
    readRuntime().core.engine.newBuilding.pressCard(buildingId)
  }

  function lobbyChanged(next?: MapRequestState | null): void {
    const { core, session } = readRuntime()
    session.update(hasMode(next) ? next : core.model.engine, true)
  }

  function beginTransition(previousMode: string): void {
    readRuntime().session.heroTransition.begin(previousMode)
  }

  function highlightBuilding(buildingId: number | null): void {
    readRuntime().rendering.views.portraitTown.highlight(buildingId)
  }

  function notify(message: string): void {
    readRuntime().core.input.notify(message)
  }

  return {
    command,
    pointer,
    refresh,
    pressBuilding,
    lobbyChanged,
    beginTransition,
    highlightBuilding,
    notify,
  }
}

function viewCallbacks(readRuntime: ReadMobileRuntime): MobileViewCallbacks {
  function toggleBattleView(): void {
    readRuntime().rendering.battleDisplay.toggleBattleView()
  }

  function currentSheet(): string {
    return readRuntime().overlays.sheet.currentKind()
  }

  function closeSheet(): void {
    readRuntime().overlays.sheet.close()
  }

  function openSheet(kind: string, title: string): void {
    readRuntime().overlays.sheet.open(kind, title)
  }

  function renderBattlePanel(): void {
    readRuntime().rendering.combatPanel.render()
  }

  function controls(): void {
    readRuntime().menus.updateControls()
  }

  function selectBattlePoint(point: BattlePoint): void {
    readRuntime().interaction.selectBattlePoint(point)
  }

  function resetView(): void {
    readRuntime().interaction.resetView()
  }

  function openBuildings(
    townId: number,
    name: string | null | undefined,
    unitId: number | undefined,
  ): void {
    void readRuntime().session.townBuildings.open({
      id: townId,
      name,
      unitId,
    })
  }

  return {
    toggleBattleView,
    currentSheet,
    closeSheet,
    openSheet,
    renderBattlePanel,
    controls,
    selectBattlePoint,
    resetView,
    openBuildings,
  }
}

export function createMobileMountCallbacks(
  readRuntime: ReadMobileRuntime,
): MobileRuntimeCallbacks {
  const engine = engineCallbacks(readRuntime)
  const views = viewCallbacks(readRuntime)

  function resetGestures(): void {
    const { core, rendering, playfield } = readRuntime()
    core.input.touches.cancel()
    core.mounted.battleControls.cancel()
    core.input.mapPan.cancel()
    playfield.release()
    core.model.selectedPoint = null
    rendering.renderer.reset()
  }

  function syncScene(): void {
    const { core, sceneMount, rendering } = readRuntime()
    const { model, mounted } = core
    const loading = mounted.shell.root.dataset.uiLoading === 'true'
    const needed = loading || !MODES_WITHOUT_SCENE.has(model.engine.mode)
    if (!needed && sceneMount.mounted) {
      resetGestures()
      const { sceneSize, surfaces } = mounted.scenery
      sceneSize.release(surfaces.scene)
      rendering.renderer.clearLayout()
    }

    sceneMount.toggle(needed)
  }

  return { ...engine, ...views, resetGestures, syncScene }
}
