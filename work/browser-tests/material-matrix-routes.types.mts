import type { MatrixCase } from './material-screen-cases.mjs'

export type MatrixRouteOptions = {
  readonly fixtureUrl: string
  readonly desktop: boolean
  readonly matrixCases: readonly MatrixCase[]
} & (
  | { readonly before: true; readonly reference: string }
  | { readonly before: false; readonly reference?: string }
)
