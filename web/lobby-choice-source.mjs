import { required } from './required-value.mjs'
const writtenTexts = new WeakMap()
export const elementIn = (parent, selector) =>
  required(parent.querySelector(selector), `lobby ${selector}`)
export const labelOf = (select) =>
  required(select.closest('label'), 'lobby choice label')
export const optionsOf = (select) =>
  [...select.options].map(({ value, textContent, disabled }) => ({
    value,
    label: textContent,
    disabled,
  }))
export const isFaction = (select) =>
  select.id === 'mobile-faction-select' ||
  select.hasAttribute('data-player-castle')
export function choiceTitle(select, mode) {
  if (select.id === 'mobile-map-select')
    return mode === 'load' ? 'Saved game' : 'Adventure map'
  if (select.id === 'mobile-faction-select') return 'Your castle'
  if (select.id === 'mobile-difficulty') return 'Difficulty'
  const player = select.closest('label')?.querySelector('.lobby-player-label')
  if (player?.textContent) return player.textContent
  return [...labelOf(select).childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join('')
    .trim()
}
export function soloMapMetadata(map, { lobbyHumanCount }) {
  const humans = Math.min(lobbyHumanCount ?? 1, map.humanSeats ?? 1)
  const castleChoices =
    humans === 1
      ? Number(map.castleChoice)
      : Math.min(humans, map.humanCastleChoices ?? 0)
  return { ...map, humans, humanSeats: humans, castleChoices }
}
export function replaceText(node, text) {
  writtenTexts.set(node, text)
  node.textContent = text
}
export function writeText(node, text, write = () => replaceText(node, text)) {
  if (writtenTexts.get(node) === text) return false
  writtenTexts.set(node, text)
  write()
  return true
}
