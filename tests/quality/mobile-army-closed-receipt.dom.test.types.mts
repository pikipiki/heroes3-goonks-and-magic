export interface ArmyUnit {
  id: number
  name: string
  count: number
}

interface Army {
  id: number
  name: string
  slots: (ArmyUnit | null)[]
}

export interface TownSnapshot {
  mode: string
  turn: boolean
  armyTownId: number
  armies: [Army, Army]
}
