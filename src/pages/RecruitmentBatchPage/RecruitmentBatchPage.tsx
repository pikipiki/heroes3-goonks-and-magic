import { RecruitmentBatchContainer } from '../../containers/recruitment/RecruitmentBatchContainer/RecruitmentBatchContainer'
import type { ReactNode } from 'react'
import type { RecruitmentBatchPageProps } from './RecruitmentBatchPage.types'

export function RecruitmentBatchPage({
  services,
}: RecruitmentBatchPageProps): ReactNode {
  return <RecruitmentBatchContainer {...services} />
}
