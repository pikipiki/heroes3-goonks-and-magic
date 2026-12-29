import { orderCodes } from './engine/order-codes.mjs'
import { mapTwoClicks } from './map-click-preferences.mjs'
import { mapDrag } from './mobile-layout.mjs'
import { projectMobileTouch } from './mobile-scene-input.mjs'

import type { LayoutPoint } from './mobile-layout.mjs'
import type {
  MobileSceneActions,
  MobileSceneActionsOptions,
} from './mobile-scene-actions.types.mjs'

const CONFIRM_ROUTE_DISTANCE = 16
const PREVIEW_ROUTE = 4
const TAP_SCENE = 1

function isNearSelection(
  point: LayoutPoint,
  selected: LayoutPoint | null,
): boolean {
  if (!selected) {
    return false
  }

  const distance = Math.hypot(selected.x - point.x, selected.y - point.y)

  return distance < CONFIRM_ROUTE_DISTANCE
}

function tapMap(point: LayoutPoint, options: MobileSceneActionsOptions): void {
  const state = options.current()
  if (!state.turn) {
    return
  }

  const twoClicks = mapTwoClicks()
  const confirm = twoClicks && isNearSelection(point, options.getSelected())
  options.select(point)
  options.heroMove.forget()
  if (confirm && state.hasPath) {
    options.select(null)
    options.command(orderCodes.moveHero)

    return
  }

  if (!twoClicks || confirm) {
    options.heroMove.begin({ heroId: state.heroId })
  }

  if (!confirm) {
    options.pointer.send(point, PREVIEW_ROUTE)
  }
}

export function createMobileSceneActions(
  options: MobileSceneActionsOptions,
): MobileSceneActions {
  function drag(distanceX: number, distanceY: number): void {
    const state = options.current()
    const layout = options.getLayout()
    if (!layout) {
      return
    }

    if (state.mode === 'map') {
      const dragDistance = mapDrag(distanceX, distanceY, layout.scale)
      options.panMap(dragDistance.x, dragDistance.y)

      return
    }

    if (state.mode === 'town' && options.townWhole()) {
      return
    }

    if (state.mode === 'battle') {
      const fixedCamera = state.battleCamera?.active
      if (fixedCamera) {
        return
      }

      if (!options.dualBattle() && !options.closeBattle()) {
        return
      }
    }

    const center = options.getFocus()
    const across =
      (center?.x ?? layout.x + layout.w / 2) - distanceX / layout.scale
    const down =
      (center?.y ?? layout.y + layout.h / 2) - distanceY / layout.scale
    const focus = { x: across, y: down }
    options.focus(focus)
    if (state.mode === 'battle') {
      options.exploreBattle(focus)
    }
  }

  function tapScene(local: LayoutPoint, held: boolean): void {
    const point = projectMobileTouch(
      local,
      options.getLayout(),
      options.getVertical(),
    )
    if (!point) {
      return
    }

    const { mode } = options.current()
    if (held) {
      if (mode === 'map') {
        options.select(null)
      }

      options.pointer.hold(point)

      return
    }

    if (mode === 'battle') {
      if (!options.dualBattle()) {
        options.battleTap(point)
      }

      return
    }

    if (mode === 'map') {
      tapMap(point, options)

      return
    }

    if (mode === 'town') {
      options.building.pressScene(point)
    }

    options.pointer.send(point, TAP_SCENE)
  }

  return { drag, tapScene }
}
