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
  const fitsSize = !size || size === scenarioSize(scenario)
  const fitsPlayers = !players || Number(players) === scenario.players
  const asksForSeats = humans !== '' || computers !== ''
  const fitsSeats = !asksForSeats || humanCount !== undefined
  const fitsFaction = !faction || faction === factionKind(scenario)
  return fitsSize && fitsPlayers && fitsSeats && fitsFaction
}
function sortedCounts(values) {
  const counts = new Set(values.filter(isWhole))
  const orderedCounts = [...counts]
  orderedCounts.sort((first, second) => first - second)
  return orderedCounts
}
export function sizeChoices(maps) {
  const sizes = new Set(maps.map(scenarioSize))
  const standardSizes = STANDARD_SIZES.filter((size) => sizes.has(size))
  const otherSizes = [...sizes].filter(
    (size) => size !== '' && !STANDARD_SIZES.includes(size),
  )
  return [...standardSizes, ...otherSizes]
}
export function playerChoices(maps) {
  const playerCounts = maps.map(({ players = NaN }) => players)
  return sortedCounts(playerCounts)
}
export function humanChoices(maps) {
  const humanCounts = maps.flatMap(humanCountsOf)
  return sortedCounts(humanCounts)
}
function computerCountsOf(scenario) {
  const humanCounts = humanCountsOf(scenario)
  return humanCounts.map((humans) => computersOf(scenario, humans))
}
export function computerChoices(maps) {
  const computerCounts = maps.flatMap(computerCountsOf)
  return sortedCounts(computerCounts)
}
export function lobbySeats(scenario, lobbyHumanCount = 1) {
  const humans = Math.min(lobbyHumanCount, scenario.humanSeats ?? 1)
  const castleChoices =
    humans === 1
      ? Number(scenario.castleChoice)
      : Math.min(humans, scenario.humanCastleChoices ?? 0)
  return { ...scenario, humans, humanSeats: humans, castleChoices }
}
