export type ScenarioCardProps = {
  scenario: {
    id: string
    name: string
    size?: string
    players?: number
    description?: string
    faction?: string
    preview?: string
  }
  selected?: boolean
  onSelect?: (id: string) => void
}
