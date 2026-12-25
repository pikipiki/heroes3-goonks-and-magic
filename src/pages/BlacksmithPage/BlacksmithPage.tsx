import { BlacksmithContainer } from '../../containers/town/BlacksmithContainer/BlacksmithContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { BlacksmithPageProps } from './BlacksmithPage.types'

export function BlacksmithPage({ services }: BlacksmithPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <BlacksmithContainer state={services.state} />
    </ScreenServicesProvider>
  )
}
