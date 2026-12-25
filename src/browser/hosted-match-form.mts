import type { HostTranslate } from './hosted-match-answer.mjs'
import { required } from './required-value.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'

const formMarkup = `
    <div class="hosted-match-settings" data-create-form>
      <label><span></span><select data-create-players></select><small data-player-help></small></label>
      <button type="button" class="hosted-scenario-choice" data-create-map data-native-click aria-haspopup="dialog" aria-controls="hosted-map-picker">
        <img src="./web/h3-theme/adventure-map.svg" alt="">
        <span><strong data-create-map-name></strong><small data-create-map-details></small><span data-create-map-label></span></span>
      </button>
      <label data-create-timer-field><span></span><select data-create-timer aria-describedby="hosted-timer-help"></select><small id="hosted-timer-help"></small></label>
      <label class="online-cheats-option"><input type="checkbox" data-create-cheats><span data-create-cheats-label></span></label>
      <div class="hosted-match-settings" data-create-roster>
        <strong></strong><small data-create-roster-count aria-live="polite"></small>
        <div data-create-castles></div>
      </div>
      <button type="button" class="primary" data-create-match="submit"></button>
    </div>
    <div class="hosted-match-settings" data-create-codes></div><p data-create-status role="status"></p>
    <dialog id="hosted-map-picker" class="lobby-picker" data-kind="map" aria-labelledby="hosted-map-title">
      <header><h2 id="hosted-map-title" tabindex="-1" autofocus></h2><button type="button" data-picker-close data-native-click>✕</button></header>
      <div class="lobby-picker-content">
        <label class="lobby-picker-search"><span></span><input type="search"></label>
        <div class="lobby-picker-grid" role="group" aria-labelledby="hosted-map-title"></div>
      </div>
    </dialog>`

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
  renderMarkup(section, formMarkup)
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
        renderMarkup(
          loader,
          '<p class="hosted-match-loading hosted-create-loading" data-create-loading role="status"></p>',
        )
      }

      const notice = required(loader.firstElementChild, 'hosted loading notice')
      if (notice.textContent !== message) notice.textContent = message
    },
    hide: () => loader.remove(),
  }
}
