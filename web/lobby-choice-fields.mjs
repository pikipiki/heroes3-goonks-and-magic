import { closestTarget } from './closest-target.mjs'
import {
  elementIn,
  optionsOf,
  soloMapMetadata,
  writeText,
} from './lobby-choice-source.mjs'
import { getLanguage } from './locale-state.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { selectionTitle, writeSelectionTitle } from './scenario-title.mjs'
import { difficultyIcon } from './setup-choice-icons.mjs'
import {
  escapeUI,
  radioChoicesMarkup,
  renderMarkup,
  setClickHandler,
} from './ui/material-components.mjs'
const mapCardMarkup =
  '<h3></h3><button type="button" class="lobby-choice-card" aria-haspopup="dialog"><img class="lobby-map-emblem" src="./web/h3-theme/adventure-map.svg" alt=""><span><small></small><strong></strong><em></em></span></button>'
const difficultyHelp = {
  en: [
    'A relaxed adventure',
    'The classic challenge',
    'Plan every move',
    'For experienced heroes',
    'Every resource matters',
  ],
  fr: [
    'Une aventure tranquille',
    'Le défi classique',
    'Planifie chaque mouvement',
    'Pour les héros expérimentés',
    'Chaque ressource compte',
  ],
}
const translated = (english, french) =>
  getLanguage() === 'fr' ? french : english
const isRadio = (select) =>
  select.id === 'mobile-difficulty' ||
  select.hasAttribute('data-custom-size') ||
  select.hasAttribute('data-player-income')
function mapSummary(state, map) {
  const french = getLanguage() === 'fr'
  if (!state.customMap)
    return map ? scenarioDetails(soloMapMetadata(map, state), french) : ''
  const { customMapOptions: custom } = state
  if (!custom) return ''
  const { size } = custom
  return scenarioDetails({ ...custom, width: size, height: size }, french)
}
function mapStatus(name, busy, load) {
  if (busy) {
    const status = name ? 'Selecting scenario…' : 'Loading scenarios…'
    return { status, action: 'Please wait…' }
  }
  if (load) return { status: name || 'Choose save', action: 'Choose save ›' }
  return { status: name || 'Choose a scenario', action: 'Browse maps ›' }
}
export function updateMapCard(host, select, state, title, open) {
  if (host.dataset.control !== 'map') {
    host.dataset.control = 'map'
    renderMarkup(host, mapCardMarkup)
    setClickHandler(elementIn(host, 'button'), () => open(select))
  }
  const load = state.mode === 'load'
  const map = state.maps?.find(({ index }) => String(index) === select.value)
  const fallback = state.customMap
    ? state.selectedMap
    : select.selectedOptions[0]?.textContent || (load ? state.selectedMap : '')
  const selection = selectionTitle(state, map, fallback)
  const name = selection.scenario + selection.detail
  const busy = select.dataset.updating === 'true'
  const { status, action } = mapStatus(name, busy, load)
  showScenarioPreview(
    host.querySelector('.lobby-map-emblem'),
    state.customMap ? undefined : map?.path,
  )
  const summary = mapSummary(state, map) || 'Selected scenario'
  writeText(elementIn(host, 'h3'), title)
  writeText(elementIn(host, 'small'), load ? 'Saved adventure' : summary)
  const heading = elementIn(host, 'strong')
  if (name && status === name)
    writeText(heading, status, () => writeSelectionTitle(heading, selection))
  else writeText(heading, status)
  writeText(elementIn(host, 'em'), action)
  elementIn(host, 'button').disabled = select.disabled || !select.options.length
}
function radioIcon(select, index) {
  if (select.id === 'mobile-difficulty') return difficultyIcon(index)
  return select.hasAttribute('data-custom-size')
    ? './web/h3-theme/adventure-map.svg'
    : './web/h3-theme/resource-gold.png'
}
function mountRadios(host, select, options, title) {
  host.dataset.control = 'radios'
  const choices = radioChoicesMarkup({
    name: `setup-${host.dataset.setting}`,
    label: title,
    className: 'lobby-choice-radios',
    choices: options.map((option, index) => ({
      ...option,
      checked: select.value === option.value,
      disabled: select.disabled || option.disabled,
      attributes: 'data-setup-choice',
      iconSrc: radioIcon(select, index),
    })),
  })
  const help =
    select.id === 'mobile-difficulty' ? '<p class="lobby-choice-help"></p>' : ''
  renderMarkup(host, `<h3>${escapeUI(title)}</h3>${choices}${help}`)
}
function listenToRadios(control, select, change) {
  if (control.listening) return
  control.listening = true
  control.host.addEventListener('change', (event) => {
    const input = closestTarget(event, '[data-setup-choice]')
    if (input?.checked) change(select, input.value)
  })
}
function mountCounter(host, select, title, change) {
  host.dataset.control = 'counter'
  const unit = select.hasAttribute('data-custom-humans')
    ? 'Human players'
    : 'New map players'
  renderMarkup(
    host,
    `<h3>${escapeUI(title)}</h3><div class="lobby-counter"><button type="button" data-counter="-1">−</button><output aria-live="polite"><strong></strong><span>${unit}</span></output><button type="button" data-counter="1">+</button></div>`,
  )
  for (const button of host.querySelectorAll('[data-counter]'))
    setClickHandler(button, () => {
      const options = optionsOf(select)
      const index = options.findIndex(({ value }) => value === select.value)
      const next = options[index + Number(button.dataset.counter)]
      if (next) change(select, next.value)
    })
}
function updateRadios(host, select, options, title) {
  host.querySelector('[data-ui-radio-group]')?.setAttribute('aria-label', title)
  for (const input of host.querySelectorAll('[data-setup-choice]')) {
    const option = options.find(({ value }) => value === input.value)
    input.checked = select.value === input.value
    input.disabled = select.disabled || Boolean(option?.disabled)
  }
  const help = host.querySelector('.lobby-choice-help')
  if (help)
    writeText(help, difficultyHelp[getLanguage()][Number(select.value)] || '')
}
function counterAction(select, less, title) {
  const humans = select.hasAttribute('data-custom-humans') ? ' humains' : ''
  return translated(
    `${less ? 'Decrease' : 'Increase'} ${title}`,
    `${less ? 'Diminuer' : 'Augmenter'} le nombre de joueurs${humans}`,
  )
}
function updateCounter(host, select, options, title) {
  const index = options.findIndex(({ value }) => value === select.value)
  for (const button of host.querySelectorAll('[data-counter]')) {
    const less = Number(button.dataset.counter) < 0
    button.disabled =
      select.disabled || (less ? index <= 0 : index >= options.length - 1)
    button.setAttribute('aria-label', counterAction(select, less, title))
  }
  elementIn(host, 'output span').textContent = select.hasAttribute(
    'data-custom-humans',
  )
    ? translated('Human players', 'Joueurs humains')
    : translated('New map players', 'Joueurs sur la nouvelle carte')
  const count = elementIn(host, 'output strong')
  if (count.textContent !== select.value) count.textContent = select.value
}
export function updateChoiceField(control, select, title, change) {
  const { host } = control
  const options = optionsOf(select)
  const radio = isRadio(select)
  const key = JSON.stringify(options.map(({ value, label }) => [value, label]))
  if (control.key !== key) {
    control.key = key
    if (radio) {
      mountRadios(host, select, options, title)
      listenToRadios(control, select, change)
    } else mountCounter(host, select, title, change)
  }
  writeText(elementIn(host, 'h3'), title)
  if (radio) updateRadios(host, select, options, title)
  else updateCounter(host, select, options, title)
}
