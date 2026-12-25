import { scenarioSize } from './scenario-details.mjs'
import type { ScenarioSeats } from './scenario-details.mjs'

export interface ScenarioMap {
  readonly width?: number | undefined
  readonly height?: number | undefined
  readonly players?: number | undefined
  readonly castleChoices?: number | undefined
  readonly humans?: number | undefined
  readonly humanCounts?: readonly number[] | undefined
}

export type FilterName = 'size' | 'players' | 'humans' | 'computers' | 'faction'

export type FilterValues = Readonly<Record<FilterName, string>>

export interface LobbySeats {
  readonly players?: number
  readonly humanSeats?: number
  readonly castleChoice?: boolean | number
  readonly humanCastleChoices?: number
}

const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'H', 'XH', 'G']

function isWhole(value: number | undefined): value is number {
  return Number.isInteger(value)
}

function humanCountsOf({
  humanCounts,
  humans,
}: ScenarioMap): readonly number[] {
  return humanCounts ?? (isWhole(humans) ? [humans] : [])
}

function computersOf({ players = NaN }: ScenarioMap, humans: number): number {
  return players - humans
}

function isAccepted(wanted: string, value: number): boolean {
  return !wanted || Number(wanted) === value
}

export function humansFor(
  scenario: ScenarioMap,
  { humans, computers }: FilterValues,
): number | undefined {
  return humanCountsOf(scenario).find(
    (count) =>
      isAccepted(humans, count) &&
      isAccepted(computers, computersOf(scenario, count)),
  )
}

function factionKind({ castleChoices = NaN }: ScenarioMap): string {
  if (castleChoices > 0) {
    return 'choice'
  }

  return castleChoices === 0 ? 'fixed' : ''
}

export function fitsFilters(
  scenario: ScenarioMap,
  filters: FilterValues,
  humanCount: number | undefined,
): boolean {
  const { size, players, humans, computers, faction } = filters

  return (
    (!size || size === scenarioSize(scenario)) &&
    (!players || Number(players) === scenario.players) &&
    ((!humans && !computers) || humanCount !== undefined) &&
    (!faction || faction === factionKind(scenario))
  )
}

function sortedCounts(values: readonly number[]): readonly number[] {
  return [...new Set(values.filter(isWhole))].sort(
    (first, second) => first - second,
  )
}

export function sizeChoices(maps: readonly ScenarioMap[]): readonly string[] {
  const sizes = [...new Set(maps.map(scenarioSize).filter(Boolean))]

  return [
    ...STANDARD_SIZES.filter((size) => sizes.includes(size)),
    ...sizes.filter((size) => !STANDARD_SIZES.includes(size)),
  ]
}

export function playerChoices(maps: readonly ScenarioMap[]): readonly number[] {
  return sortedCounts(maps.map(({ players = NaN }) => players))
}

export function humanChoices(maps: readonly ScenarioMap[]): readonly number[] {
  return sortedCounts(maps.flatMap(humanCountsOf))
}

export function computerChoices(
  maps: readonly ScenarioMap[],
): readonly number[] {
  return sortedCounts(
    maps.flatMap((scenario) =>
      humanCountsOf(scenario).map((count) => computersOf(scenario, count)),
    ),
  )
}

export function lobbySeats<Map extends LobbySeats>(
  scenario: Map,
  lobbyHumanCount = 1,
): Map & ScenarioSeats {
  const humans = Math.min(lobbyHumanCount, scenario.humanSeats ?? 1)
  const castleChoices =
    humans === 1
      ? Number(scenario.castleChoice)
      : Math.min(humans, scenario.humanCastleChoices ?? 0)

  return { ...scenario, humans, humanSeats: humans, castleChoices }
}
