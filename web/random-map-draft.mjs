export const MAP_SIZES = Object.freeze({
  small: 36,
  medium: 72,
  large: 108,
  extraLarge: 144,
})
export const FEWEST_PLAYERS = 2
export const MOST_PLAYERS = 8
const DRAFT_KEY = 'heroes-goonk.lobby-draft'
const DRAFT_PARAMETER = 'custom-game'
const DRAFT_LENGTH = 4
const KNOWN_SIZES = Object.values(MAP_SIZES)
const FIRST_DRAFT = {
  players: FEWEST_PLAYERS,
  humans: 1,
  size: MAP_SIZES.extraLarge,
  underground: false,
}
function clamp(lowest, value, highest) {
  return Math.max(lowest, Math.min(highest, value))
}
function readSaved() {
  try {
    const { searchParams } = new URL(location.href)
    return JSON.parse(
      searchParams.get(DRAFT_PARAMETER) ??
        sessionStorage.getItem(DRAFT_KEY) ??
        'null',
    )
  } catch {
    return null
  }
}
export function withPlayers(draft, players) {
  const humans = draft.humans <= players ? draft.humans : 1
  return { ...draft, players, humans }
}
export function readMapDraft() {
  const saved = readSaved()
  const values = Array.isArray(saved) ? saved : []
  if (values.length < DRAFT_LENGTH) {
    return FIRST_DRAFT
  }
  const [playerCount, humanCount, size, underground] = values.map(Number)
  const players = clamp(
    FEWEST_PLAYERS,
    playerCount || FEWEST_PLAYERS,
    MOST_PLAYERS,
  )
  const humans = clamp(1, humanCount || 1, players)
  const chosenSize =
    KNOWN_SIZES.find((known) => known === size) ?? FIRST_DRAFT.size
  const hasUnderground = underground === 1
  return {
    players,
    humans,
    size: chosenSize,
    underground: hasUnderground,
  }
}
