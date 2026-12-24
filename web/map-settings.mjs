export const MAP_SETTINGS_KEY = 'heroes-goonk.map-settings'
export const MAP_SPEEDS = [
  { value: 200, label: 'Lente' },
  { value: 150, label: 'Normale' },
  { value: 100, label: 'Rapide' },
  { value: 50, label: 'Très rapide' },
  { value: 25, label: 'Maximum' },
  { value: 0, label: 'Instantanée' },
]
function isRecord(input) {
  return typeof input === 'object' && input !== null
}
function isFiniteNumber(input) {
  return Number.isFinite(input)
}
function isMapSpeed(input) {
  return MAP_SPEEDS.some((speed) => speed.value === input)
}
function requireSender(send) {
  if (!send) throw new TypeError('send is not a function')
  return send
}
export function parseMapSettings(value) {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!isRecord(parsed)) {
      return null
    }
    const { moveTime, hideEnemyMoves } = parsed
    return isMapSpeed(moveTime) && typeof hideEnemyMoves === 'boolean'
      ? { moveTime, hideEnemyMoves }
      : null
  } catch {
    return null
  }
}
export function createMapSettings({ send, storage } = {}) {
  const store = () => storage || globalThis.localStorage
  let saved = null
  try {
    const raw = store()?.getItem(MAP_SETTINGS_KEY)
    saved = parseMapSettings(raw)
  } catch {}
  let value = saved || { moveTime: 150, hideEnemyMoves: false }
  let pending = null
  let ready = false
  return {
    get current() {
      return { ...value, ready, pending: !!pending }
    },
    observe(native) {
      if (!isRecord(native)) {
        return
      }
      const { moveTime: nativeMoveTime, enemyMoveTime: nativeEnemyMoveTime } =
        native
      if (
        !isFiniteNumber(nativeMoveTime) ||
        !isFiniteNumber(nativeEnemyMoveTime)
      )
        return
      const actual = {
        moveTime: MAP_SPEEDS.some((speed) => speed.value === nativeMoveTime)
          ? nativeMoveTime
          : 150,
        hideEnemyMoves: nativeEnemyMoveTime < 0,
      }
      if (!ready) {
        ready = true
        if (saved) {
          pending = { ...value }
          requireSender(send)(value)
        } else {
          value = actual
        }
        return
      }
      if (pending) {
        if (
          nativeMoveTime === pending.moveTime &&
          nativeEnemyMoveTime ===
            (pending.hideEnemyMoves ? -1 : pending.moveTime)
        ) {
          pending = null
        }
      } else {
        value = actual
      }
    },
    change(patch) {
      const next = parseMapSettings({ ...value, ...patch })
      if (!ready || !next) {
        return false
      }
      value = next
      pending = { ...next }
      let persisted = true
      try {
        store().setItem(MAP_SETTINGS_KEY, JSON.stringify(next))
      } catch {
        persisted = false
      }
      requireSender(send)(next)
      return persisted
    },
  }
}
