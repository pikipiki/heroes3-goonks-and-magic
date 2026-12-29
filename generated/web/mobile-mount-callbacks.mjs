const MODES_WITHOUT_SCENE = new Set(['menu', 'lobby', 'load', 'campaign'])
function hasMode(state) {
  return typeof state?.mode === 'string'
}
function engineCallbacks(readRuntime) {
  const command = (...values) => readRuntime().core.engine.command(...values)
  const pointer = (...values) =>
    readRuntime().core.input.mobilePointer.send(...values)
  function refresh() {
    const { core, session } = readRuntime()
    session.update(core.model.engine, true)
  }
  function pressBuilding(buildingId) {
    readRuntime().core.engine.newBuilding.pressCard(buildingId)
  }
  function lobbyChanged(next) {
    const { core, session } = readRuntime()
    session.update(hasMode(next) ? next : core.model.engine, true)
  }
  function beginTransition(previousMode) {
    readRuntime().session.heroTransition.begin(previousMode)
  }
  function highlightBuilding(buildingId) {
    readRuntime().rendering.views.portraitTown.highlight(buildingId)
  }
  function notify(message) {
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
function viewCallbacks(readRuntime) {
  function toggleBattleView() {
    readRuntime().rendering.battleDisplay.toggleBattleView()
  }
  function currentSheet() {
    return readRuntime().overlays.sheet.currentKind()
  }
  function closeSheet() {
    readRuntime().overlays.sheet.close()
  }
  function openSheet(kind, title) {
    readRuntime().overlays.sheet.open(kind, title)
  }
  function renderBattlePanel() {
    readRuntime().rendering.combatPanel.render()
  }
  function controls() {
    readRuntime().menus.updateControls()
  }
  function selectBattlePoint(point) {
    readRuntime().interaction.selectBattlePoint(point)
  }
  function resetView() {
    readRuntime().interaction.resetView()
  }
  function openBuildings(townId, name, unitId) {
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
export function createMobileMountCallbacks(readRuntime) {
  const engine = engineCallbacks(readRuntime)
  const views = viewCallbacks(readRuntime)
  function resetGestures() {
    const { core, rendering, playfield } = readRuntime()
    core.input.touches.cancel()
    core.mounted.battleControls.cancel()
    core.input.mapPan.cancel()
    playfield.release()
    core.model.selectedPoint = null
    rendering.renderer.reset()
  }
  function syncScene() {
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
