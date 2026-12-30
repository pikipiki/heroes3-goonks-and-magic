interface TroopStack {
  id: number
  name?: string
  count: number
}

export interface TroopState {
  mode: 'hero'
  turn: boolean
  armies: [{ id: number; slots: [TroopStack | null, TroopStack] }]
}
