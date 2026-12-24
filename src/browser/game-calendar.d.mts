export interface GameDate {
  readonly weekday: number
  readonly week: number
  readonly month: number
  readonly untilNextWeek: number
}

export declare function gameDate(day: unknown): GameDate | null
