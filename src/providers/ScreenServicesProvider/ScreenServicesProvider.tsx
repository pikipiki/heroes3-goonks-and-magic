import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type {
  ScreenServices,
  ScreenServicesProviderProps,
} from './ScreenServicesProvider.types'

const ServicesContext = createContext<ScreenServices | null>(null)

export function useScreenServices(): ScreenServices {
  const services = useContext(ServicesContext)

  if (!services) {
    throw new Error('ScreenServicesProvider is missing')
  }

  return services
}

export function ScreenServicesProvider({
  services,
  children,
}: ScreenServicesProviderProps): ReactNode {
  return <ServicesContext value={services}>{children}</ServicesContext>
}
