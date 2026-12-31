import { paintWideBattle, wantsReliefBattle } from './battle-vertical.mjs'
import { markWideField } from './battle-wide-shown.mjs'
import {
  canWidenBattle,
  sendWideBattle,
} from './engine/engine-battle-field.mjs'
import {
  battlePictures,
  battleSpriteBounds,
} from './engine/engine-pictures.mjs'
import type { BattleMarksView } from './battle-marks.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type { VerticalGeometry } from './battle-vertical.types.mjs'
import type { WideField } from './battle-wide-field.types.mjs'

const LONGEST_WAIT = 3000
const FIELD_WIDTH = 800
const NEARLY_WHOLE = 0.95

function isWidePlace({
  clientWidth,
  clientHeight,
}: HTMLCanvasElement): boolean {
  return clientWidth > clientHeight
}

function fieldPointIn(
  geometry: VerticalGeometry | undefined,
  point: BattlePoint,
): BattlePoint | undefined {
  return geometry?.pick(point) ?? geometry?.unproject(point)
}

function canShowWide(canvas: HTMLCanvasElement): boolean {
  const isPossible = canWidenBattle() && wantsReliefBattle()

  return isPossible && isWidePlace(canvas)
}

export function createWideField(): WideField {
  let openedAt: number | undefined
  let hasFailed = false
  let geometry: VerticalGeometry | undefined

  function close(): void {
    if (openedAt !== undefined) {
      sendWideBattle(false)
      markWideField(undefined)
    }

    openedAt = undefined
    geometry = undefined
  }

  function leave(): void {
    close()
    hasFailed = false
  }

  function paint(
    brush: CanvasRenderingContext2D,
    { state, layout, selected, tracking }: BattleMarksView,
  ): boolean {
    const { canvas } = brush

    if (hasFailed || !canShowWide(canvas)) {
      close()

      return false
    }

    const moment = performance.now()

    if (openedAt === undefined) {
      openedAt = moment
      sendWideBattle(true)
      markWideField((point) => fieldPointIn(geometry, point))
    }

    const size = { width: canvas.clientWidth, height: canvas.clientHeight }
    const pictures = { ...battlePictures(), bounds: battleSpriteBounds() }

    geometry = paintWideBattle(brush, size, {
      state,
      selected,
      pictures,
      tracking,
      isClose: layout.w < FIELD_WIDTH * NEARLY_WHOLE,
    })

    if (geometry) {
      openedAt = moment
    }

    hasFailed = moment - openedAt > LONGEST_WAIT

    return true
  }

  return { leave, paint }
}
