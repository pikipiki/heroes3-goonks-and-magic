export interface VersionModuleRuntime {
  instantiate(bytes: BufferSource): Promise<{
    readonly instance: {
      readonly exports: {
        readonly v?: () => number
      }
    }
  }>
}
