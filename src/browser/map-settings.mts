export const MAP_SETTINGS_KEY = 'heroes-goonk.map-settings'

export type MapSpeed = 0 | 25 | 50 | 100 | 150 | 200

export const MAP_SPEEDS: readonly { value: MapSpeed; label: string }[] = [
  { value: 200, label: 'Lente' },
  { value: 150, label: 'Normale' },
  { value: 100, label: 'Rapide' },
  { value: 50, label: 'Très rapide' },
  { value: 25, label: 'Maximum' },
  { value: 0, label: 'Instantanée' },
]

export interface MapSettings {
  moveTime: number
  hideEnemyMoves: boolean
}

type SendSettings = (value: MapSettings) => void

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null
}

function isFiniteNumber(input: unknown): input is number {
  return Number.isFinite(input)
}

function isMapSpeed(input: unknown): input is number {
  return MAP_SPEEDS.some((speed) => speed.value === input)
}

function requireSender(send: SendSettings | undefined): SendSettings {
  if (!send) throw new TypeError('send is not a function')

  return send
}

export function parseMapSettings(value: unknown): MapSettings | null {
  try {
    const parsed: unknown =
      typeof value === 'string' ? JSON.parse(value) : value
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

export function createMapSettings({
  send,
  storage,
}: {
  send?: SendSettings
  storage?: Pick<Storage, 'getItem' | 'setItem'>
} = {}) {
  const store = (): Pick<Storage, 'getItem' | 'setItem'> =>
    storage || globalThis.localStorage

  let saved: MapSettings | null = null
  try {
    const raw: string | null | undefined = store()?.getItem(MAP_SETTINGS_KEY)
    saved = parseMapSettings(raw)
  } catch {}

  let value: MapSettings = saved || { moveTime: 150, hideEnemyMoves: false }
  let pending: MapSettings | null = null
  let ready = false

  return {
    get current() {
      return { ...value, ready, pending: !!pending }
    },
    observe(native: unknown) {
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

      const actual: MapSettings = {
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
    change(patch: Partial<MapSettings>) {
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
