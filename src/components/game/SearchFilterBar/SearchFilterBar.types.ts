import type React from 'react'
import type { SetupHeroFilter } from '../setup-hero.types'

export type SearchFilterBarProps = {
  query: string
  onQuery?: (value: string) => void
  filters?: SetupHeroFilter[]
  count: number
  onReset?: () => void
  busy?: boolean
  children?: React.ReactNode
}
