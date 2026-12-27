import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { renderMaterialNodes } from './ui/mui-runtime.mjs'

import type { HostTranslate } from './hosted-match-answer.mjs'

const MAP_PICKER_ID = 'hosted-map-picker'
const MAP_TITLE_ID = 'hosted-map-title'
const TIMER_HELP_ID = 'hosted-timer-help'
const SCENARIO_PREVIEW = './web/h3-theme/adventure-map.svg'

function createMapTrigger(): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'hosted-scenario-choice'
  button.dataset['createMap'] = ''
  button.dataset['nativeClick'] = ''
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-controls', MAP_PICKER_ID)

  const preview = document.createElement('img')
  preview.setAttribute('src', SCENARIO_PREVIEW)
  preview.alt = ''

  const label = document.createElement('span')
  const name = document.createElement('strong')
  name.dataset['createMapName'] = ''
  const details = document.createElement('small')
  details.dataset['createMapDetails'] = ''
  const action = document.createElement('span')
  action.dataset['createMapLabel'] = ''
  label.append(name, details, action)
  button.append(preview, label)

  return button
}

function createMapPicker(): HTMLDialogElement {
  const picker = document.createElement('dialog')
  picker.id = MAP_PICKER_ID
  picker.className = 'lobby-picker'
  picker.dataset['kind'] = 'map'
  picker.setAttribute('aria-labelledby', MAP_TITLE_ID)

  const heading = document.createElement('h2')
  heading.id = MAP_TITLE_ID
  heading.tabIndex = -1
  heading.setAttribute('autofocus', '')
  const close = document.createElement('button')
  close.type = 'button'
  close.dataset['pickerClose'] = ''
  close.dataset['nativeClick'] = ''
  close.textContent = '✕'
  const header = document.createElement('header')
  header.append(heading, close)

  const input = document.createElement('input')
  input.type = 'search'
  const search = document.createElement('label')
  search.className = 'lobby-picker-search'
  search.append(document.createElement('span'), input)
  const grid = document.createElement('div')
  grid.className = 'lobby-picker-grid'
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-labelledby', MAP_TITLE_ID)
  const content = document.createElement('div')
  content.className = 'lobby-picker-content'
  content.append(search, grid)
  picker.append(header, content)

  return picker
}

function createPlayersField(): HTMLLabelElement {
  const players = document.createElement('select')
  players.dataset['createPlayers'] = ''
  const help = document.createElement('small')
  help.dataset['playerHelp'] = ''
  const label = document.createElement('label')
  label.append(document.createElement('span'), players, help)

  return label
}

function createTimerField(): HTMLLabelElement {
  const timer = document.createElement('select')
  timer.dataset['createTimer'] = ''
  timer.setAttribute('aria-describedby', TIMER_HELP_ID)
  const help = document.createElement('small')
  help.id = TIMER_HELP_ID
  const label = document.createElement('label')
  label.dataset['createTimerField'] = ''
  label.append(document.createElement('span'), timer, help)

  return label
}

function createCheatsField(): HTMLLabelElement {
  const label = document.createElement('label')
  label.className = 'online-cheats-option'
  const checkbox = document.createElement('input')
  checkbox.type = 'checkbox'
  checkbox.dataset['createCheats'] = ''
  const copy = document.createElement('span')
  copy.dataset['createCheatsLabel'] = ''
  label.append(checkbox, copy)

  return label
}

function createRoster(): HTMLDivElement {
  const roster = document.createElement('div')
  roster.className = 'hosted-match-settings'
  roster.dataset['createRoster'] = ''
  const count = document.createElement('small')
  count.dataset['createRosterCount'] = ''
  count.setAttribute('aria-live', 'polite')
  const castles = document.createElement('div')
  castles.dataset['createCastles'] = ''
  roster.append(document.createElement('strong'), count, castles)

  return roster
}

function createMatchSettings(): HTMLElement[] {
  const form = document.createElement('div')
  form.className = 'hosted-match-settings'
  form.dataset['createForm'] = ''

  const submit = document.createElement('button')
  submit.type = 'button'
  submit.className = 'primary'
  submit.dataset['createMatch'] = 'submit'
  form.append(
    createPlayersField(),
    createMapTrigger(),
    createTimerField(),
    createCheatsField(),
    createRoster(),
    submit,
  )

  const codes = document.createElement('div')
  codes.className = 'hosted-match-settings'
  codes.dataset['createCodes'] = ''
  const status = document.createElement('p')
  status.dataset['createStatus'] = ''
  status.setAttribute('role', 'status')

  return [form, codes, status, createMapPicker()]
}

export const elementIn = <Kind extends Element = HTMLElement>(
  parent: Element,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `hosted ${selector}`)

export function createStatusSlot() {
  const host = document.createElement('div')
  host.className = 'hosted-status-slot'

  return host
}

export function mountForm() {
  const section = document.createElement('section')
  section.className = 'hosted-match-settings'
  const contents = createMatchSettings()
  renderMaterialNodes(section, contents)
  const timer = elementIn<HTMLSelectElement>(section, '[data-create-timer]')
  const roster = elementIn(section, '[data-create-roster]')

  return {
    section,
    timer,
    roster,
    form: elementIn(section, '[data-create-form]'),
    submit: elementIn<HTMLButtonElement>(section, '[data-create-match=submit]'),
    players: elementIn<HTMLSelectElement>(section, '[data-create-players]'),
    map: elementIn<HTMLButtonElement>(section, '[data-create-map]'),
    picker: elementIn<HTMLDialogElement>(section, '#hosted-map-picker'),
    cheats: elementIn<HTMLInputElement>(section, '[data-create-cheats]'),
    timerField: required(timer.closest('label'), 'hosted timer label'),
    mapName: elementIn(section, '[data-create-map-name]'),
    mapDetails: elementIn(section, '[data-create-map-details]'),
    rosterCount: elementIn(roster, '[data-create-roster-count]'),
    codes: elementIn(section, '[data-create-codes]'),
    status: elementIn(section, '[data-create-status]'),
  }
}

export type HostedForm = ReturnType<typeof mountForm>

const write = (node: Element | null, text: string) => {
  required(node, 'hosted form label').textContent = text
}

export function labelForm(form: HostedForm, translate: HostTranslate) {
  const { section, roster, submit, players, mapName, timer } = form
  write(
    section.querySelector('[data-create-cheats-label]'),
    translate(
      'Allow cheats for all players',
      'Autoriser la triche pour tous les joueurs',
    ),
  )
  write(
    roster.querySelector('strong'),
    translate('Players and starting factions', 'Joueurs et factions de départ'),
  )
  write(
    submit,
    translate(
      'Create match and get code',
      'Créer la partie et obtenir le code',
    ),
  )
  write(
    players.previousElementSibling,
    translate('Total players', 'Nombre total de joueurs'),
  )
  write(
    section.querySelector('[data-player-help]'),
    translate(
      'Includes humans and computers.',
      'Humains et ordinateurs compris.',
    ),
  )
  mapName.setAttribute('translate', 'no')
  write(mapName, translate('Choose a map', 'Choisir une carte'))
  write(
    section.querySelector('[data-create-map-label]'),
    translate('Browse maps ›', 'Parcourir les cartes ›'),
  )
  write(
    timer.previousElementSibling,
    translate('Adventure turn timer', 'Chrono du tour sur la carte'),
  )
  write(
    timer.nextElementSibling,
    translate(
      'Pauses during battles between players.',
      'En pause pendant les combats entre joueurs.',
    ),
  )
  players.replaceChildren(
    ...Array.from({ length: 7 }, (_unused, index) => {
      const count = String(index + 2)

      return new Option(count, count)
    }),
  )
}

export function createLaunchButton(translate: HostTranslate) {
  const launch = createUIElement('button')
  launch.type = 'button'
  launch.textContent = translate('Launch game', 'Lancer la partie')
  launch.className = 'primary'

  return launch
}

export function fillTimer(
  timer: HTMLSelectElement,
  durations: readonly number[],
  translate: HostTranslate,
) {
  const previous = timer.value
  timer.replaceChildren(
    ...durations.map((minutes) => {
      const duration = minutes < 1 ? `${minutes * 60} s` : `${minutes} min`
      const label =
        minutes === 0 ? translate('No timer', 'Sans chrono') : duration

      return new Option(label, String(minutes))
    }),
  )
  if ([...timer.options].some(({ value }) => value === previous))
    timer.value = previous
}

export function createLoader(section: Element) {
  const loader = createStatusSlot()

  return {
    show(message: string) {
      if (!section.isConnected) return

      if (!loader.parentNode) {
        section.prepend(loader)
        const notice = document.createElement('p')
        notice.className = 'hosted-match-loading hosted-create-loading'
        notice.dataset['createLoading'] = ''
        notice.setAttribute('role', 'status')
        loader.append(notice)
      }

      const notice = required(loader.firstElementChild, 'hosted loading notice')
      if (notice.textContent !== message) notice.textContent = message
    },
    hide: () => loader.remove(),
  }
}
