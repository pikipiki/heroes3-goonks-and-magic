import type { TownItem, TownItemState } from '../contracts/town.types.mjs'

const BUILD_DURATION = 1.6
const GLOW_SPEED = 6

export interface TownGrowth {
  readonly step: (
    items: readonly TownItem[],
    hovered: number | undefined,
    elapsed: number,
  ) => readonly TownItemState[]
}

export function createTownGrowth(): TownGrowth {
  let known = new Map<string, TownItemState>()

  return {
    step: (items, hovered, elapsed) => {
      const added = items.filter(({ name }) => !known.has(name))
      const start = added.length === 1 ? 0 : 1
      const approach = 1 - Math.exp(-elapsed * GLOW_SPEED)
      const next = new Map<string, TownItemState>()

      const states: TownItemState[] = []

      for (const building of items) {
        const { name } = building
        const { built, glow } = known.get(name) ?? { built: start, glow: 0 }
        const isHovered = building.id !== undefined && building.id === hovered
        const state = {
          built: Math.min(1, built + elapsed / BUILD_DURATION),
          glow: glow + (Number(isHovered) - glow) * approach,
        }

        next.set(name, state)
        states.push(state)
      }

      known = next

      return states
    },
  }
}
