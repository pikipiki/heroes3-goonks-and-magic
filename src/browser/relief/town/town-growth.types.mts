import type { TownItem, TownItemState } from '../contracts/town.types.mjs'

export interface TownGrowth {
  readonly step: (
    items: readonly TownItem[],
    hovered: number | undefined,
    elapsed: number,
  ) => readonly TownItemState[]
}
