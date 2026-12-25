export interface TownPickerRequest {
  readonly setting: string
  readonly ready: boolean
}

export interface TownPickerControl {
  readonly request: TownPickerRequest | null
  readonly open: (setting: string, pictures: readonly string[]) => Promise<void>
  readonly close: () => void
}
