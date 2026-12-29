import type { ViewportSize } from 'playwright-core'
import type { HeroArmy } from '../../src/browser/hero-sheet-data.mts'
import type { NativeJourney } from './native-journey.mjs'

interface ScenarioObject {
  readonly instanceName: string
  readonly type: string
}

interface ServicesScenario {
  readonly name: string
  readonly objects: readonly ScenarioObject[]
  readonly option: string
  readonly water?: readonly (readonly [column: number, row: number])[]
  readonly viewport?: ViewportSize
}

interface ResourceState {
  readonly resources: readonly number[]
}

interface ArmyState {
  readonly armies: readonly HeroArmy[]
}

export const wood: 0
export const gold: 6

export function enableOption(
  journey: Pick<NativeJourney, 'page' | 'engine'>,
  option: string,
): Promise<readonly number[]>

export function playServices(
  scenario: ServicesScenario,
  play: (journey: NativeJourney) => void | Promise<void>,
): Promise<void>

export function walkTo(
  journey: Pick<NativeJourney, 'page' | 'engine' | 'words'>,
  offset: { readonly right: number; readonly down: number },
): Promise<void>

export function spent(
  before: ResourceState,
  after: ResourceState,
  resource: number,
): number

export function armyOf(state: ArmyState, owner: string): [string, number][]
