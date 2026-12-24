export interface ResourceDescriptor {
  readonly index: number
  readonly id: number
  readonly key: string
  readonly name: string
  readonly scope: string
  readonly icon: string
  readonly value: number
  readonly baseline: boolean
}

export interface AssetLocation {
  readonly path: string
  readonly url?: string
}

export declare const resourceDescriptors: (
  values: unknown,
  metadata?: unknown,
  language?: string,
) => ResourceDescriptor[]

export declare const resourceIconURL: (
  resource: ResourceDescriptor,
  entries?: readonly AssetLocation[],
) => string
