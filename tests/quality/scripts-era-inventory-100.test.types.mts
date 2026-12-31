import type { buildCompatibilityInventory } from '../../scripts/era-bridge/compatibility/inventory.mjs'

type Inventory = ReturnType<typeof buildCompatibilityInventory>

interface ActorConfiguration {
  readonly sourceId: number | null
  readonly historicalWholeActorContract?: { readonly scope: string }
}

export interface InventoryReport {
  readonly creatureConfigs: readonly ActorConfiguration[]
  readonly nativeMechanisms: readonly {
    readonly implementation: readonly unknown[]
  }[]
  readonly artifacts: readonly {
    readonly sourceId: number
    readonly active: boolean
  }[]
  readonly uncataloguedArtifactConfigs: readonly unknown[]
  readonly summary: Inventory['summary']
}
