import { HillFortContainer } from '../../containers/town/HillFortContainer/HillFortContainer'
import type { ReactNode } from 'react'
import type { HillFortPageProps } from './HillFortPage.types'

export function HillFortPage({ services }: HillFortPageProps): ReactNode {
  return <HillFortContainer {...services} />
}
