import { MithrilContainer } from '../../containers/town/MithrilContainer/MithrilContainer'
import type { ReactNode } from 'react'
import type { MithrilPageProps } from './MithrilPage.types'

export function MithrilPage({ services }: MithrilPageProps): ReactNode {
  return <MithrilContainer {...services} />
}
