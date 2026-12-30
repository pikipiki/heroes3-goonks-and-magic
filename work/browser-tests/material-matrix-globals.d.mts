export {}

declare global {
  const calls: readonly Readonly<
    Parameters<
      NonNullable<NonNullable<typeof globalThis.Module>['_vcmiMobileCommand']>
    >
  >[]

  interface Window {
    readonly calls: typeof calls & { length: number }
  }
}
