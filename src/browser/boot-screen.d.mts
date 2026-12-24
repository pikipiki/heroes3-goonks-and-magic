export interface TemporaryBoot {
  readonly start: () => Promise<unknown>
  readonly plan: (bytes: number) => void
  readonly ready: () => void
  readonly fail: (error: unknown) => void
}

export declare function createTemporaryBoot(
  status: Element | null,
): TemporaryBoot
