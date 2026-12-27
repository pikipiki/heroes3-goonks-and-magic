import type { TownBuildingProjectStepsProps } from '../TownBuildingProjectSteps/TownBuildingProjectSteps.types'

export interface TownBuildingProjectProps {
  readonly label: string
  readonly goalLabel: string
  readonly goalName: string
  readonly expanded: boolean
  readonly steps: TownBuildingProjectStepsProps
  readonly onExpanded: (expanded: boolean) => void
}
