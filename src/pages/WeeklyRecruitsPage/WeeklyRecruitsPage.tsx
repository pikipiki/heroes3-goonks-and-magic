import { WeeklyRecruitsContainer } from '../../containers/recruitment/WeeklyRecruitsContainer/WeeklyRecruitsContainer'
import type { ReactNode } from 'react'
import type { WeeklyRecruitsPageProps } from './WeeklyRecruitsPage.types'

export function WeeklyRecruitsPage({
  services,
}: WeeklyRecruitsPageProps): ReactNode {
  return <WeeklyRecruitsContainer {...services} />
}
