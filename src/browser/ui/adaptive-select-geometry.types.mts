export type SelectMenuDirection = 'auto' | 'down' | 'up'

export interface SelectMenuGeometryInput {
  readonly measuredTop: number | null | undefined
  readonly measuredBottom: number | null | undefined
  readonly viewportHeight: number
  readonly optionCount: number
  readonly direction?: SelectMenuDirection | null
}

export interface SelectMenuGeometry {
  readonly opensDown: boolean
  readonly availableHeight: number
}
