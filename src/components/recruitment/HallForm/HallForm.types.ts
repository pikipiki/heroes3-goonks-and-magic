import type { ReactNode } from 'react'
import type { HallFormView } from '../../../utils/recruitmentHallView.types'

export interface HallFormProps {
  readonly form: HallFormView
  readonly price: ReactNode
  readonly lockLabel: string
  readonly attachPicture: (canvas: HTMLCanvasElement) => () => void
  readonly onPress: (unitId: number) => void
  readonly onFocus: (unitId: number) => void
}
