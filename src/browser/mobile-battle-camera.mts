import { defaultBattleView } from './battle-preferences.mjs'
import { nativeBattleClose } from './battle-scene.mjs'
import { orderCodes } from './engine/order-codes.mjs'

import type { VerticalGeometry } from './battle-vertical.mjs'
import type {
  MobileBattleCamera,
  MobileBattleCameraOptions,
  NativeBattleView,
} from './mobile-battle-camera.types.mjs'

export function createMobileBattleCamera({
  root,
  rootSize,
  scene,
  getMode,
  sendOrder,
}: MobileBattleCameraOptions): MobileBattleCamera {
  let portraitVertical = false
  let verticalCommand = false
  let geometry: VerticalGeometry | null = null
  let view: NativeBattleView = 'whole'

  function isPortrait(): boolean {
    return rootSize.width < rootSize.height
  }

  function verticalActive(): boolean {
    const portraitBattle = getMode() === 'battle' && isPortrait()

    return portraitBattle && portraitVertical
  }

  function orientedView(): NativeBattleView {
    return isPortrait() ? 'whole' : view
  }

  function syncVertical(): void {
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

  function setGeometry(next: VerticalGeometry): void {
    geometry = next
  }

  function prepareBattle(): void {
    portraitVertical = defaultBattleView() === 'vertical'
  }

  function resetView(): void {
    view = 'whole'
  }

  function toggleView(): void {
    if (isPortrait()) {
      portraitVertical = !portraitVertical

      return
    }

    const close = nativeBattleClose(scene.clientWidth, scene.clientHeight, view)
    view = close ? 'whole' : 'close'
  }

  return {
    get view() {
      return view
    },
    get geometry() {
      return geometry
    },
    verticalActive,
    orientedView,
    syncVertical,
    setGeometry,
    prepareBattle,
    resetView,
    toggleView,
  }
}
