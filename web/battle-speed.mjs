export const BATTLE_SPEED_KEY = 'heroes-goonk.battle-speed'
export const BATTLE_SPEEDS = [
  { value: 1, label: 'Lente' },
  { value: 2, label: 'Normale' },
  { value: 3, label: 'Rapide' },
]
const defaultSpeed = 2
const isSpeed = (speed) => BATTLE_SPEEDS.some(({ value }) => value === speed)

export function createBattleSpeed(send) {
  let chosen
  try {
    const saved = Number(localStorage.getItem(BATTLE_SPEED_KEY))
    if (isSpeed(saved)) chosen = saved
  } catch {
    chosen = undefined
  }
  let current = chosen ?? defaultSpeed
  let ready = false
  return {
    get current() {
      return { speed: current, ready }
    },
    observe(native) {
      if (!Number.isFinite(native)) return
      const waiting = chosen !== undefined && native !== chosen
      if (!ready && waiting) send(chosen)
      ready = true
      if (!waiting) chosen = undefined
      if (!waiting && isSpeed(native)) current = native
    },
    change(speed) {
      if (!ready || !isSpeed(speed)) return false
      current = speed
      chosen = speed
      send(speed)
      try {
        localStorage.setItem(BATTLE_SPEED_KEY, String(speed))
        return true
      } catch {
        return false
      }
    },
  }
}
