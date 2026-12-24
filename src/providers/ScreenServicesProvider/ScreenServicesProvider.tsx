import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type { ScreenServices } from '../../browser/screen-services.mjs'

const ServicesContext = createContext<ScreenServices | null>(null)

export function useScreenServices(): ScreenServices {
  const services = useContext(ServicesContext)
  if (!services) {
    throw new Error('ScreenServicesProvider is missing')
  }
  return services
}

export interface ScreenServicesProviderProps {
  readonly services: ScreenServices
  readonly children: ReactNode
}

export const ScreenServicesProvider = ({
  services,
  children,
}: ScreenServicesProviderProps): ReactNode => (
  <ServicesContext value={services}>{children}</ServicesContext>
)
