export interface SplitButtonOption {
  readonly value?: unknown
  readonly label?: unknown
  readonly selected?: unknown
  readonly disabled?: unknown
}

export interface SplitButtonOptions {
  readonly className?: string
  readonly confirmChildren?: readonly Node[]
  readonly confirmAttributes?: Readonly<Record<string, string>>
  readonly selectMarker?: string
  readonly menuLabel?: string
  readonly options?: readonly SplitButtonOption[]
  readonly disabled?: boolean
}
