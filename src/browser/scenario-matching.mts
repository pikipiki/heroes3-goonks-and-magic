import { scenarioSize } from './scenario-details.mjs'
import type { ScenarioSeats } from './scenario-details.mjs'
import type {
  FilterValues,
  LobbySeats,
  ScenarioMap,
} from './scenario-matching.types.mjs'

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

  const fitsSize = !size || size === scenarioSize(scenario)
  const fitsPlayers = !players || Number(players) === scenario.players
  const asksForSeats = humans !== '' || computers !== ''
  const fitsSeats = !asksForSeats || humanCount !== undefined
  const fitsFaction = !faction || faction === factionKind(scenario)

  return fitsSize && fitsPlayers && fitsSeats && fitsFaction
}

function sortedCounts(values: readonly number[]): readonly number[] {
  const counts = new Set(values.filter(isWhole))

  const orderedCounts = [...counts]

  orderedCounts.sort((first, second) => first - second)

  return orderedCounts
}

export function sizeChoices(maps: readonly ScenarioMap[]): readonly string[] {
  const sizes = new Set(maps.map(scenarioSize))
  const standardSizes = STANDARD_SIZES.filter((size) => sizes.has(size))
  const otherSizes = [...sizes].filter(
    (size) => size !== '' && !STANDARD_SIZES.includes(size),
  )

  return [...standardSizes, ...otherSizes]
}

export function playerChoices(maps: readonly ScenarioMap[]): readonly number[] {
  const playerCounts = maps.map(({ players = NaN }) => players)

  return sortedCounts(playerCounts)
}

export function humanChoices(maps: readonly ScenarioMap[]): readonly number[] {
  const humanCounts = maps.flatMap(humanCountsOf)

  return sortedCounts(humanCounts)
}

function computerCountsOf(scenario: ScenarioMap): readonly number[] {
  const humanCounts = humanCountsOf(scenario)

  return humanCounts.map((humans) => computersOf(scenario, humans))
}

export function computerChoices(
  maps: readonly ScenarioMap[],
): readonly number[] {
  const computerCounts = maps.flatMap(computerCountsOf)

  return sortedCounts(computerCounts)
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
