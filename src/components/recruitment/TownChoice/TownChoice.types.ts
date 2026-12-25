import type { RecruitTownView } from '../../../utils/weeklyRecruitsView.types'

export interface TownChoiceProps {
  readonly town: RecruitTownView
  readonly towns: readonly RecruitTownView[]
  readonly label: string
  readonly onChoose: (townId: number) => void
}
