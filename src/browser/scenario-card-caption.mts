import type { ScenarioCardCaption } from './scenario-card-caption.types.mjs'

const CAPTION_SEPARATOR = ' · '
const PLAYER_LABEL_SEPARATOR = ' '
const ABSENT_VALUE = ''

export function scenarioCardCaption(
  size: string | number | null | undefined,
  players: string | number | null | undefined,
  playerLabel: string,
  faction?: string,
): ScenarioCardCaption {
  const displayedSize = size ?? ABSENT_VALUE
  const displayedPlayers = players ?? ABSENT_VALUE
  const captionText = `${displayedSize}${CAPTION_SEPARATOR}${displayedPlayers}${PLAYER_LABEL_SEPARATOR}${playerLabel}`

  if (faction === undefined || faction === '') {
    return { text: captionText, faction: undefined }
  }

  return { text: captionText, faction }
}
