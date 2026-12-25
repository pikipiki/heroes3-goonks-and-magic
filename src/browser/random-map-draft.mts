export interface RandomMapDraft {
  readonly players: number
  readonly humans: number
  readonly size: number
  readonly underground: boolean
}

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
const KNOWN_SIZES: readonly number[] = Object.values(MAP_SIZES)

const FIRST_DRAFT: RandomMapDraft = {
  players: FEWEST_PLAYERS,
  humans: 1,
  size: MAP_SIZES.extraLarge,
  underground: false,
}

function clamp(lowest: number, value: number, highest: number): number {
  return Math.max(lowest, Math.min(highest, value))
}

function readSaved(): unknown {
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

export function withPlayers(
  draft: RandomMapDraft,
  players: number,
): RandomMapDraft {
  const humans = draft.humans <= players ? draft.humans : 1

  return { ...draft, players, humans }
}

export function readMapDraft(): RandomMapDraft {
  const saved = readSaved()
  const values: readonly unknown[] = Array.isArray(saved) ? saved : []

  if (values.length < DRAFT_LENGTH) {
    return FIRST_DRAFT
  }

  const [playerCount, humanCount, size, underground] = values.map(Number)
  const players = clamp(
    FEWEST_PLAYERS,
    playerCount || FEWEST_PLAYERS,
    MOST_PLAYERS,
  )

  return {
    players,
    humans: clamp(1, humanCount || 1, players),
    size:
      size !== undefined && KNOWN_SIZES.includes(size)
        ? size
        : FIRST_DRAFT.size,
    underground: underground === 1,
  }
}
