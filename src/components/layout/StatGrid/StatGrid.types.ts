export interface StatGridEntry {
  readonly name: string
  readonly value: string
}

export interface StatGridProps {
  readonly label: string
  readonly stats: readonly StatGridEntry[]
}
