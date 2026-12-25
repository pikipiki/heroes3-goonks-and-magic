import { scenarioSize } from './scenario-details.mjs'
const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'H', 'XH', 'G']
function isWhole(value) {
  return Number.isInteger(value)
}
function humanCountsOf({ humanCounts, humans }) {
  return humanCounts ?? (isWhole(humans) ? [humans] : [])
}
function computersOf({ players = NaN }, humans) {
  return players - humans
}
function isAccepted(wanted, value) {
  return !wanted || Number(wanted) === value
}
export function humansFor(scenario, { humans, computers }) {
  return humanCountsOf(scenario).find(
    (count) =>
      isAccepted(humans, count) &&
      isAccepted(computers, computersOf(scenario, count)),
  )
}
function factionKind({ castleChoices = NaN }) {
  if (castleChoices > 0) {
    return 'choice'
  }
  return castleChoices === 0 ? 'fixed' : ''
}
export function fitsFilters(scenario, filters, humanCount) {
  const { size, players, humans, computers, faction } = filters
  return (
    (!size || size === scenarioSize(scenario)) &&
    (!players || Number(players) === scenario.players) &&
    ((!humans && !computers) || humanCount !== undefined) &&
    (!faction || faction === factionKind(scenario))
  )
}
function sortedCounts(values) {
  return [...new Set(values.filter(isWhole))].sort(
    (first, second) => first - second,
  )
}
export function sizeChoices(maps) {
  const sizes = [...new Set(maps.map(scenarioSize).filter(Boolean))]
  return [
    ...STANDARD_SIZES.filter((size) => sizes.includes(size)),
    ...sizes.filter((size) => !STANDARD_SIZES.includes(size)),
  ]
}
export function playerChoices(maps) {
  return sortedCounts(maps.map(({ players = NaN }) => players))
}
export function humanChoices(maps) {
  return sortedCounts(maps.flatMap(humanCountsOf))
}
export function computerChoices(maps) {
  return sortedCounts(
    maps.flatMap((scenario) =>
      humanCountsOf(scenario).map((count) => computersOf(scenario, count)),
    ),
  )
}
export function lobbySeats(scenario, lobbyHumanCount = 1) {
  const humans = Math.min(lobbyHumanCount, scenario.humanSeats ?? 1)
  const castleChoices =
    humans === 1
      ? Number(scenario.castleChoice)
      : Math.min(humans, scenario.humanCastleChoices ?? 0)
  return { ...scenario, humans, humanSeats: humans, castleChoices }
}
