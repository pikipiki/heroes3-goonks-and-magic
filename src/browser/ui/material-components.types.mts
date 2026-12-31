export interface MaterialField {
  readonly element: HTMLElement
  readonly input: HTMLInputElement
}

export interface FieldOptions {
  readonly type?: string
  readonly name?: string
  readonly value?: string | number
  readonly min?: number
  readonly disabled?: boolean
  readonly checked?: boolean
  readonly defaultChecked?: boolean
}

export interface PanelMount {
  readonly mounted: boolean
  readonly show: () => void
  readonly hide: () => void
  readonly toggle: (visible: boolean) => void
}

export interface RatingOptions {
  readonly value: number
  readonly max?: number
  readonly label?: string
}

export interface MaterialSelects {
  readonly update: () => void
  readonly close: () => void
}

export interface Chip {
  readonly label: string
  readonly tone?: string
}

export interface StatComparisonRow {
  readonly name: string
  readonly short: string
  readonly value: string | number
  readonly gain?: Chip | null
  readonly progress?: {
    readonly value: number
    readonly buffer: number
    readonly label: string
  }
}

export interface ConfirmationOptions {
  readonly container: Element
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string
  readonly cancelLabel?: string
}
