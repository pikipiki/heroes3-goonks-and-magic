import { factionArtPaths } from './faction-art.mjs'
import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'
import {
  renderMaterialNodes,
  showHostedCastleCard,
  showHostedCastleChoice,
} from './ui/mui-runtime.mjs'

export interface Faction {
  readonly id?: number
  readonly key?: string
  readonly name: string
}

export interface CastleChoice extends Faction {
  readonly id: number
}

interface CastleSeat {
  readonly color?: number
  readonly human?: boolean
  readonly computer?: boolean
}

export interface CastleScenario {
  readonly castles?: readonly (readonly CastleChoice[] | null | undefined)[]
  readonly seats?: readonly (CastleSeat | null | undefined)[]
  readonly fixedCastles?: readonly (Faction | null | undefined)[]
}

export interface CastleRecord {
  readonly container: HTMLElement
  readonly card: HTMLElement
  readonly button: HTMLButtonElement | undefined
  readonly color: number
  readonly role: HTMLElement | undefined
  readonly canBeHuman: boolean
  readonly choices: readonly CastleChoice[]
  readonly fixed: Faction | null | undefined
  value: number | null
}

type Translator = (english: string, french: string) => string

interface CastleTexts {
  readonly text: Translator
  readonly colors: readonly string[]
  readonly random: CastleChoice
}

export const elementIn = <Kind extends Element>(
  parent: Element,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `castle ${selector}`)

export function castleTexts(isFrench: unknown): CastleTexts {
  const text: Translator = (english, french) => (isFrench ? french : english)

  return {
    text,
    colors: isFrench
      ? [
          'Rouge',
          'Bleu',
          'Beige',
          'Vert',
          'Orange',
          'Violet',
          'Turquoise',
          'Rose',
        ]
      : ['Red', 'Blue', 'Tan', 'Green', 'Orange', 'Purple', 'Teal', 'Pink'],
    random: { id: -1, name: text('Random castle', 'Château aléatoire') },
  }
}

const CASTLE_TITLE_ID = 'hosted-castle-title'

function pickerContent(): HTMLElement[] {
  const title = document.createElement('h2')
  title.id = CASTLE_TITLE_ID
  title.tabIndex = -1
  title.setAttribute('autofocus', '')

  const close = document.createElement('button')
  close.type = 'button'
  close.dataset['castleClose'] = ''
  close.dataset['nativeClick'] = ''
  close.textContent = '✕'

  const header = document.createElement('header')
  header.append(title, close)

  const grid = document.createElement('div')
  grid.className = 'lobby-picker-grid'
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-labelledby', CASTLE_TITLE_ID)
  const content = document.createElement('div')
  content.className = 'lobby-picker-content'
  content.append(grid)

  return [header, content]
}

export function createPicker(text: Translator): HTMLDialogElement {
  const picker = document.createElement('dialog')
  picker.id = 'hosted-castle-picker'
  picker.className = 'lobby-picker'
  picker.dataset.kind = 'castle'
  picker.setAttribute('aria-labelledby', CASTLE_TITLE_ID)
  const contents = pickerContent()
  renderMaterialNodes(picker, contents)
  elementIn(picker, 'header button').setAttribute(
    'aria-label',
    text('Close castle picker', 'Fermer le choix du château'),
  )

  return picker
}

export function setRole(group: HTMLElement, value: string) {
  group.dataset.role = value
  for (const button of group.querySelectorAll('button'))
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.castleRole === value),
    )
}

function createRoleToggle(color: string, text: Translator) {
  const role = document.createElement('div')
  role.className = 'hosted-role-toggle'
  role.setAttribute('role', 'group')
  role.setAttribute(
    'aria-label',
    `${text('Player type', 'Type de joueur')} · ${color}`,
  )
  const labels = {
    human: text('Human', 'Humain'),
    computer: text('Computer', 'Ordinateur'),
  }
  for (const [value, label] of Object.entries(labels)) {
    const button = createUIElement('button')
    button.type = 'button'
    button.dataset.castleRole = value
    button.dataset.nativeClick = ''
    const check = document.createElement('span')
    check.setAttribute('aria-hidden', 'true')
    check.textContent = '✓'
    button.append(check, label)
    role.append(button)
  }

  setRole(role, 'human')

  return role
}

function roleLabel(
  colorId: number,
  slot: CastleSeat | null | undefined,
  text: Translator,
) {
  const label = document.createElement('small')
  const guest =
    slot?.human === false
      ? text('Computer', 'Ordinateur')
      : text('Human', 'Humain')
  label.textContent = colorId === 0 ? text('Host', 'Hôte') : guest

  return label
}

function createHeading(colorId: number, colorName: string) {
  const header = document.createElement('div')
  header.className = 'hosted-castle-heading'
  const heading = document.createElement('h3')
  const color = document.createElement('i')
  color.className = 'lobby-player-colour'
  color.dataset.playerColour = String(colorId)
  color.setAttribute('aria-hidden', 'true')
  heading.append(color, colorName)
  header.append(heading)

  return header
}

function createCard(seat: number, picker: HTMLElement, isChoice: boolean) {
  const card = document.createElement(isChoice ? 'button' : 'div')
  card.className = 'lobby-choice-card'
  if (!(card instanceof HTMLButtonElement)) return { card, button: undefined }

  card.type = 'button'
  card.dataset.castleSeat = String(seat)
  card.dataset.nativeClick = ''
  card.setAttribute('aria-haspopup', 'dialog')
  card.setAttribute('aria-controls', picker.id)

  return { card, button: card }
}

export function createChoice(
  { value }: CastleRecord,
  faction: CastleChoice,
): HTMLButtonElement {
  const choice = faction.id === -1 ? null : faction.id
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset.castleChoice = String(choice ?? '')
  button.dataset.nativeClick = ''
  const selected = value === choice
  button.setAttribute('aria-pressed', String(selected))
  const selectedMark = selected ? '✓' : null
  const artwork = factionArtPaths(faction)
  showHostedCastleChoice(button, artwork, { name: faction.name, selectedMark })

  return button
}

function selectedFaction(
  { choices, value, fixed }: CastleRecord,
  { text, random }: CastleTexts,
): Faction {
  if (choices.length) return choices.find((item) => item.id === value) ?? random

  return fixed ?? { name: text('Map faction', 'Faction de la carte') }
}

export function renderCard(record: CastleRecord, texts: CastleTexts) {
  const { text, random } = texts
  const selected = selectedFaction(record, texts)
  const faction = selected.id === -1 ? random : selected
  const caption = text('Starting faction', 'Faction de départ')
  const actionLabel = record.choices.length
    ? text('Choose castle ›', 'Choisir le château ›')
    : text('🔒 Fixed by the map', '🔒 Imposée par la carte')
  const artwork = factionArtPaths(faction)
  showHostedCastleCard(record.card, artwork, {
    caption,
    factionName: faction.name,
    actionLabel,
  })

  return faction
}

export function createRecord(
  scenario: CastleScenario,
  seat: number,
  picker: HTMLElement,
  { text, colors }: CastleTexts,
): CastleRecord {
  const slot = scenario.seats?.[seat]
  const choices = scenario.castles?.[seat] ?? []
  const color = slot?.color ?? seat
  const colorName = String(colors[color])
  const container = document.createElement('section')
  const header = createHeading(color, colorName)
  const role =
    slot?.human && slot.computer && color !== 0
      ? createRoleToggle(colorName, text)
      : undefined
  header.append(role ?? roleLabel(color, slot, text))
  const { card, button } = createCard(seat, picker, choices.length > 0)
  container.append(header, card)

  return {
    container,
    card,
    button,
    color,
    role,
    canBeHuman: slot?.human !== false,
    choices,
    fixed: scenario.fixedCastles?.[seat],
    value: null,
  }
}
