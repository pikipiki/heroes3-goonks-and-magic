export interface MobileVariantFixture {
  acknowledge: (() => void) | undefined
  calls: unknown[]
  errors: string[]
}
