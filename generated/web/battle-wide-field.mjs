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
const LONGEST_WAIT = 3000
const FIELD_WIDTH = 800
const NEARLY_WHOLE = 0.95
function isWidePlace({ clientWidth, clientHeight }) {
  return clientWidth > clientHeight
}
function fieldPointIn(geometry, point) {
  return geometry?.pick(point) ?? geometry?.unproject(point)
}
function canShowWide(canvas) {
  const isPossible = canWidenBattle() && wantsReliefBattle()
  return isPossible && isWidePlace(canvas)
}
export function createWideField() {
  let openedAt
  let hasFailed = false
  let geometry
  function close() {
    if (openedAt !== undefined) {
      sendWideBattle(false)
      markWideField(undefined)
    }
    openedAt = undefined
    geometry = undefined
  }
  function leave() {
    close()
    hasFailed = false
  }
  function paint(brush, { state, layout, selected, tracking }) {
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
