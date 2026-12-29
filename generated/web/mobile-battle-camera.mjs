import { defaultBattleView } from './battle-preferences.mjs'
import { nativeBattleClose } from './battle-scene.mjs'
import { orderCodes } from './engine/order-codes.mjs'
export function createMobileBattleCamera({
  root,
  rootSize,
  scene,
  getMode,
  sendOrder,
}) {
  let portraitVertical = false
  let verticalCommand = false
  let geometry = null
  let view = 'whole'
  function isPortrait() {
    return rootSize.width < rootSize.height
  }
  function verticalActive() {
    const portraitBattle = getMode() === 'battle' && isPortrait()
    return portraitBattle && portraitVertical
  }
  function orientedView() {
    return isPortrait() ? 'whole' : view
  }
  function syncVertical() {
    const active = verticalActive()
    if (active !== verticalCommand) {
      verticalCommand = active
      sendOrder(orderCodes.setVerticalBattle, active ? 1 : 0, 0)
    }
    const marked = String(active)
    if (root.dataset.verticalBattle !== marked) {
      root.dataset.verticalBattle = marked
    }
    if (!active) {
      geometry = null
    }
  }
  function setGeometry(next) {
    geometry = next
  }
  function prepareBattle() {
    portraitVertical = defaultBattleView() === 'vertical'
  }
  function resetView() {
    view = 'whole'
  }
  function toggleView() {
    if (isPortrait()) {
      portraitVertical = !portraitVertical
      return
    }
    const close = nativeBattleClose(scene.clientWidth, scene.clientHeight, view)
    view = close ? 'whole' : 'close'
  }
  function getView() {
    return view
  }
  function getGeometry() {
    return geometry
  }
  return {
    getView,
    getGeometry,
    verticalActive,
    orientedView,
    syncVertical,
    setGeometry,
    prepareBattle,
    resetView,
    toggleView,
  }
}
