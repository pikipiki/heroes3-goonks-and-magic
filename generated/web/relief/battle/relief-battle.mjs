import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { createBattlePainter } from './battle-painter.mjs'
import { placeBattle } from './battle-placement.mjs'
export function openReliefBattle({ host, quality, read, onShown, onLeave }) {
  let shownCamera
  function onCamera(next) {
    shownCamera = next
  }
  function place(reading, size) {
    return shownCamera && placeBattle(shownCamera, reading, size)
  }
  function prepare(graphics) {
    return Promise.resolve(createBattlePainter(graphics, { read, onCamera }))
  }
  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave,
    prepare,
  })
  if (!session) {
    return undefined
  }
  const { isReady, wake, rest, close } = session
  return { place, isReady, wake, rest, close }
}
