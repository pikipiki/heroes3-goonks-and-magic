import type { ReactNode } from 'react'
import type { ServiceKey, ServiceOption } from '../services.types'

export interface RuleOptionRowProps {
  readonly label: string
  readonly description?: ReactNode
  readonly checked?: boolean
  readonly onChange?: ((value: ServiceKey | boolean) => void) | undefined
  readonly options?: readonly ServiceOption[]
  readonly value?: ServiceKey
  readonly disabled?: boolean
  readonly reason?: string
}
