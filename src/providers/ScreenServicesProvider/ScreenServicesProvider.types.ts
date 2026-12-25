import type { ReactNode } from 'react'
import type { SendOrder } from '../../browser/engine/order-codes.mjs'

export interface ScreenServices {
  readonly send: SendOrder
}

export interface ScreenServicesProviderProps {
  readonly services: ScreenServices
  readonly children: ReactNode
}
