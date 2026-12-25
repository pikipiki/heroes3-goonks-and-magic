export interface DeviceAdvice {
  readonly device: string
  readonly steps: string
}

export interface HelpLink {
  readonly label: string
  readonly address: string
}

export interface StorageAdviceProps {
  readonly devices: readonly DeviceAdvice[]
  readonly notes: readonly string[]
  readonly links: readonly HelpLink[]
}
