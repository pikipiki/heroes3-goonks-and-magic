export interface RadarMetric {
  readonly name: string
  readonly min?: number
  readonly max?: number
}

export interface RadarSeries {
  readonly id?: string
  readonly label?: string
  readonly color?: string | undefined
  readonly data: readonly number[]
  readonly fillArea?: boolean
  readonly hideMark?: boolean
  readonly valueFormatter?: (
    value: number,
    context: { readonly dataIndex: number },
  ) => string
}

export interface RadarModel {
  readonly metrics: readonly RadarMetric[]
  readonly series: readonly RadarSeries[]
  readonly label?: string
  readonly margin?: {
    readonly top: number
    readonly bottom: number
    readonly left: number
    readonly right: number
  }
}

export declare function renderRadar(
  host: Element,
  options: RadarModel & { readonly height: number },
): void

export declare function disposeRadar(host: Element): void
