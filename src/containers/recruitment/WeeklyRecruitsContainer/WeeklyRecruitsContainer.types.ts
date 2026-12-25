import type { WeeklyRecruitsServices } from '../../../browser/weekly-recruits.mjs'
import type { TownRecruits } from '../../../utils/weeklyRecruitsView.types'

export type WeeklyRecruitsContainerProps = WeeklyRecruitsServices

export interface TownRosterProps {
  readonly view: TownRecruits
  readonly onChooseTown: (townId: number) => void
}

export interface WeekNoteProps {
  readonly week: string
}
