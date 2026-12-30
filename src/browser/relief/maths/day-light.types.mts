import type { DayLight } from '../contracts/relief.types.mjs'

export type LightRow = Omit<DayLight, 'towardsSun'> & {
  readonly hour: number
  readonly elevation: number
}
