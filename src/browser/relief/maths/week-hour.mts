const LAST_DAY = 7
const HOURS_PER_DAY = 0.1

export function weekHour(weekday: number): number {
  const safeDay = Number.isNaN(weekday) ? 1 : weekday
  const lowestDay = Math.max(1, safeDay)
  const boundedDay = Math.min(LAST_DAY, lowestDay)
  const hour = boundedDay * HOURS_PER_DAY

  return hour
}
