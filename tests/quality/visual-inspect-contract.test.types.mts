import type { MockInstance } from 'vitest'

export interface InspectionFixture {
  root: string
  baselineDir: string
  output: MockInstance<typeof console.log>
}
