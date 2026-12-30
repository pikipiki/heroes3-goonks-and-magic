export type ReliefChoice = 'off' | 'light' | 'high'
export type ReliefPlace = 'town' | 'battle' | 'map'

export interface ReliefPreferences {
  readonly choice: ReliefChoice
  readonly places: Readonly<Record<ReliefPlace, boolean>>
}
