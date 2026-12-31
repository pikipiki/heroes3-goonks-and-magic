import type { Page } from 'playwright-core'

interface AdventureSetup {
  readonly enabled?: boolean
  readonly adventureFixture?: string
  readonly adventureChoices?: readonly (readonly [number, number])[]
}

export interface AdventureFrame {
  readonly mode: string
  readonly heroMoving?: boolean
  readonly hasPath?: boolean
  readonly movement: number
}

interface TravelReport {
  readonly movementCosts: readonly number[]
  readonly landStepBonus: number
}

export interface CartScenario {
  boot(setup: AdventureSetup): Promise<void>
  page(): Page
  wait(
    condition: (previous: number) => boolean,
    previous: number,
  ): Promise<unknown>
  report: { readonly scenarios: TravelReport[] }
  state(): Promise<AdventureFrame>
  approachEnemy(): Promise<void>
}
