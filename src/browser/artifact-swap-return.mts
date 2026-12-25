import { heroOrders } from './engine/hero-orders.mjs'
import type { NativeCommand } from './battle-state.mjs'

export interface ArtifactSlot {
  readonly slot: number
  readonly name?: string | null
  readonly allowed?: boolean
}

export interface ArtifactHeroWindow {
  readonly slots: readonly ArtifactSlot[]
  readonly backpack: readonly ArtifactSlot[]
  readonly picked?: unknown
}

export interface ArtifactSwapReturn {
  begin(
    sourceSlot: number | null,
    destination: ArtifactSlot,
    movingName: string | null | undefined,
  ): void
  settle(heroWindow: ArtifactHeroWindow | null | undefined): boolean
}

interface PendingSwap {
  readonly sourceSlot: number
  readonly targetSlot: number
  readonly movingName: string | null | undefined
  readonly returning: boolean
  updates: number
}

const settleLimit = 6

export function artifactReturnSlot(
  heroWindow: ArtifactHeroWindow,
  sourceSlot: number,
): number | undefined {
  const source = [...heroWindow.slots, ...heroWindow.backpack].find(
    (slot) => slot.slot === sourceSlot,
  )
  if (source?.allowed && !source.name) return sourceSlot

  return heroWindow.backpack.find((slot) => slot.allowed && !slot.name)?.slot
}

function placedAt(
  heroWindow: ArtifactHeroWindow,
  slotNumber: number,
): string | null | undefined {
  return [...heroWindow.slots, ...heroWindow.backpack].find(
    (slot) => slot.slot === slotNumber,
  )?.name
}

export function createArtifactSwapReturn(
  command: NativeCommand,
): ArtifactSwapReturn {
  let pending: PendingSwap | null = null

  const waitAgain = (swap: PendingSwap): boolean => {
    swap.updates += 1
    if (swap.updates < settleLimit) return true

    pending = null

    return false
  }

  return {
    begin(sourceSlot, destination, movingName) {
      pending =
        sourceSlot !== null && destination.name
          ? {
              sourceSlot,
              targetSlot: destination.slot,
              movingName,
              returning: false,
              updates: 0,
            }
          : null
    },
    settle(heroWindow) {
      if (!pending) return false

      if (!heroWindow?.picked) {
        pending = null

        return false
      }

      if (pending.returning) return waitAgain(pending)

      if (placedAt(heroWindow, pending.targetSlot) !== pending.movingName)
        return waitAgain(pending)

      const slot = artifactReturnSlot(heroWindow, pending.sourceSlot)
      if (slot === undefined) {
        pending = null

        return false
      }

      pending = { ...pending, returning: true, updates: 0 }
      heroOrders.pressArtifact(command, slot)

      return true
    },
  }
}
