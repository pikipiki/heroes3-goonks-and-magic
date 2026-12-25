import { RecruitmentHallContainer } from '../../containers/recruitment/RecruitmentHallContainer/RecruitmentHallContainer'
import type { ReactNode } from 'react'
import type { RecruitmentHallPageProps } from './RecruitmentHallPage.types'

export function RecruitmentHallPage({
  services,
}: RecruitmentHallPageProps): ReactNode {
  return <RecruitmentHallContainer {...services} />
}
