import type { Locator, Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'
import type {
  ConstructionCatalogue,
  ConstructionRoute,
} from './construction-catalogue.mjs'

export interface ConstructionProject {
  readonly state: {
    readonly mode: string
    readonly turn: boolean
    readonly townFaction: string
    readonly townName: string
    readonly armyTownId: number
    readonly resources: number[]
    readonly buildings: ConstructionCatalogue['buildings']
  }
  readonly target: { readonly id: number; readonly name: string }
  readonly target26: ConstructionRoute
}
export interface ConstructionScene {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly sheet: Locator
  readonly goal: Locator
  readonly back: Locator
  readonly steps: Locator
  layout(): Promise<unknown>
  openProject(
    project: Pick<ConstructionProject, 'state' | 'target'>,
  ): Promise<void>
}
