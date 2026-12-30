import type { Locator } from 'playwright'
import type { MatrixState } from './material-screen-cases.mjs'

export type ShellParts = Record<
  'menu' | 'resources' | 'calendar' | 'navigation' | 'scene',
  Locator
>
export type ShellState =
  (MatrixState & { resources?: undefined; day?: undefined }) | MatrixState
export type ShellViewport = { width: number; height: number }
