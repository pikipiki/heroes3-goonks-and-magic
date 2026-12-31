import type { DayLight } from '../contracts/relief.types.mjs'

const LOWEST_SUN = 0.5
const SHADOW_STRETCH = 0.66
const SHADOW_DARKNESS = { day: 0.82, night: 0.6 }

export function mapShadow({
  towardsSun,
  night,
}: DayLight): readonly [number, number, number] {
  const [across, upward, away] = towardsSun
  const stretch = SHADOW_STRETCH / Math.max(upward, LOWEST_SUN)
  const { day: byDay, night: atNight } = SHADOW_DARKNESS

  return [-across * stretch, -away * stretch, byDay + (atNight - byDay) * night]
}
