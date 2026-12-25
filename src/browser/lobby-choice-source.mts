import { required } from './required-value.mjs'
import type { ScenarioMap } from './scenario-filter-fields.mjs'

export interface LobbyMap extends ScenarioMap {
  readonly index: number
  readonly name?: string
  readonly path?: string
  readonly scenario?: string
  readonly humanSeats?: number
  readonly castleChoice?: boolean | number
  readonly humanCastleChoices?: number
}

interface CustomMap {
  readonly players?: number
  readonly humans?: number
  readonly size?: number
  readonly levels?: number
}

interface FactionKey {
  readonly id: number
  readonly key?: string
}

interface LobbySeat {
  readonly color: number | string
  readonly factions?: readonly FactionKey[]
}

export interface LobbyChoiceState {
  readonly mode?: string
  readonly maps?: readonly LobbyMap[]
  readonly players?: readonly LobbySeat[]
  readonly factions?: readonly FactionKey[]
  readonly selectedMap?: string
  readonly lobbyHumanCount?: number
  readonly customMap?: boolean
  readonly customMapOptions?: CustomMap
}

export interface LobbyOption {
  readonly value: string
  readonly label: string
  readonly disabled: boolean
}

export interface LobbyControl {
  readonly host: HTMLElement
  key?: string
  listening?: boolean
}

export type LobbyControls = Map<HTMLSelectElement, LobbyControl>
export type OpenPicker = (select: HTMLSelectElement) => void
export type ChangeChoice = (select: HTMLSelectElement, value: string) => void

const writtenTexts = new WeakMap<Element, string>()

export const elementIn = <Kind extends Element = HTMLElement>(
  parent: Element,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `lobby ${selector}`)

export const labelOf = (select: Element) =>
  required(select.closest('label'), 'lobby choice label')

export const optionsOf = (select: HTMLSelectElement): LobbyOption[] =>
  [...select.options].map(({ value, textContent, disabled }) => ({
    value,
    label: textContent,
    disabled,
  }))

export const isFaction = (select: Element) =>
  select.id === 'mobile-faction-select' ||
  select.hasAttribute('data-player-castle')

export function choiceTitle(select: Element, mode: string | undefined) {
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

export function soloMapMetadata(
  map: LobbyMap,
  { lobbyHumanCount }: LobbyChoiceState,
) {
  const humans = Math.min(lobbyHumanCount ?? 1, map.humanSeats ?? 1)
  const castleChoices =
    humans === 1
      ? Number(map.castleChoice)
      : Math.min(humans, map.humanCastleChoices ?? 0)

  return { ...map, humans, humanSeats: humans, castleChoices }
}

export function replaceText(node: Element, text: string) {
  writtenTexts.set(node, text)
  node.textContent = text
}

export function writeText(
  node: Element,
  text: string,
  write: () => void = () => replaceText(node, text),
) {
  if (writtenTexts.get(node) === text) return false

  writtenTexts.set(node, text)
  write()

  return true
}
