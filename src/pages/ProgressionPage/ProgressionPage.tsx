import { ProgressionContainer } from '../../containers/progression/ProgressionContainer/ProgressionContainer'
import type { ReactNode } from 'react'
import type { ProgressionPageProps } from './ProgressionPage.types'

export function ProgressionPage({ services }: ProgressionPageProps): ReactNode {
  return <ProgressionContainer {...services} />
}
