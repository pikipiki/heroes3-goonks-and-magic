export interface TownBuildingProjectStep {
  id: number
  label: string
  completed: boolean
}

export interface TownBuildingProjectStepsProps {
  label: string
  activeId: number | undefined
  steps: readonly TownBuildingProjectStep[]
}
