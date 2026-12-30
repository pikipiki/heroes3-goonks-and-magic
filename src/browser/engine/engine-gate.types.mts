export interface EngineOrderSource {
  readonly Module?:
    | Pick<NonNullable<typeof globalThis.Module>, '_vcmiMobileCommand'>
    | undefined
}
