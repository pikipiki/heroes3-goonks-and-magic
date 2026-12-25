import { SpellbookContainer } from '../../containers/spells/SpellbookContainer/SpellbookContainer'
import type { ReactNode } from 'react'
import type { SpellbookPageProps } from './SpellbookPage.types'

export function SpellbookPage({ services }: SpellbookPageProps): ReactNode {
  return <SpellbookContainer {...services} />
}
