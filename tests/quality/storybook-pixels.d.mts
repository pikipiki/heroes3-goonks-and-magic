import type { PNG } from 'pngjs'

export interface StorybookPixelComparison {
  readonly changedPixels: number
  readonly toleratedPixels: number
  readonly diff: PNG
}

export function compareStorybookPixels(
  expected: Buffer,
  actual: Buffer,
): StorybookPixelComparison
