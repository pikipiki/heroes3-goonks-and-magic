import type { MockInstance } from 'vitest'

export interface ScreenMap {
  screens: {
    key: string
    files: string[]
    tokens: string[]
    variants: number
  }[]
}

export interface InspectionFixture {
  root: string
  baselineDir: string
  output: MockInstance<typeof console.log>
}
