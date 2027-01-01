import type { Locator } from 'playwright-core'
import type {
  PublishedState,
  PublishedStateObserver,
} from './native-published-state.mjs'
import type {
  JourneyWords,
  JourneyOptions,
  JourneyControls,
  NativeJourney,
  AdventureControls,
} from './native-journey.types.mts'

export type {
  JourneyWords,
  JourneyOptions,
  JourneyControls,
  NativeJourney,
  AdventureControls,
} from './native-journey.types.mts'

export const phrases: Readonly<Record<'en' | 'fr', JourneyWords>>

export function openNativeJourney(
  options: JourneyOptions,
): Promise<NativeJourney>

export function chooseAction(
  journey: JourneyControls,
  name: string | RegExp,
): Promise<void>

export function openLobby(
  journey: AdventureControls,
): Promise<PublishedState & { readonly mode: 'lobby' }>

export function selectScenario(
  journey: AdventureControls,
  name: string,
): Promise<PublishedState>

export function beginAdventure(journey: AdventureControls): Promise<void>

export function startScenario(
  journey: AdventureControls,
  name: string,
): Promise<void>

export function openTown(
  journey: AdventureControls,
  name: string | RegExp,
): Promise<PublishedState & { readonly mode: 'town' }>

export function separateRouteAndMove(journey: JourneyControls): Promise<void>

export function tapBesideHero(
  journey: JourneyControls & {
    readonly engine: Pick<PublishedStateObserver, 'current'>
  },
  offset: { readonly right: number; readonly down: number },
): Promise<void>

export function countDistinctFrames(
  locator: Locator,
  expected: number,
): Promise<number>

export function closePanel<Mode extends string>(
  journey: AdventureControls,
  mode: Mode,
): Promise<PublishedState & { readonly mode: Mode }>
