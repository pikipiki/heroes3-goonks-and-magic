import { required } from './required-value.mjs'
import {
  computerChoices,
  fitsFilters,
  humanChoices,
  humansFor as humansForValues,
  playerChoices,
  sizeChoices,
} from './scenario-matching.mjs'
import {
  createMaterialSelects,
  renderMarkup,
} from './ui/material-components.mjs'
const inactiveField = { value: '' }
export const inactiveFields = {
  size: inactiveField,
  players: inactiveField,
  humans: inactiveField,
  computers: inactiveField,
  faction: inactiveField,
}
const elementIn = (parent, selector) =>
  required(parent.querySelector(selector), `scenario ${selector}`)
function valuesOf({ size, players, humans, computers, faction }) {
  return {
    size: size.value,
    players: players.value,
    humans: humans.value,
    computers: computers.value,
    faction: faction.value,
  }
}
export function humansFor(map, fields) {
  return humansForValues(map, valuesOf(fields))
}
export function fitsFields(map, fields, humanCount) {
  return fitsFilters(map, valuesOf(fields), humanCount)
}
export function createFilterPanel(search, apply) {
  const panel = document.createElement('div')
  panel.className = 'scenario-filters'
  required(search.closest('label'), 'scenario search label').after(panel)
  renderMarkup(
    panel,
    `
    <details data-ui-accordion class="scenario-filter-disclosure">
      <summary data-filter-summary></summary>
      <div class="scenario-filter-fields">
        <label><span></span><select data-filter="humans"></select></label>
        <label><span></span><select data-filter="computers"></select></label>
        <label><span></span><select data-filter="size"></select></label>
        <label><span></span><select data-filter="players"></select></label>
        <label><span></span><select data-filter="faction"></select></label>
      </div>
    </details>
    <div class="scenario-filter-status"><span role="status"></span></div>`,
  )
  panel.addEventListener('change', apply)
  const field = (name) => elementIn(panel, `select[data-filter=${name}]`)
  const fields = {
    size: field('size'),
    players: field('players'),
    humans: field('humans'),
    computers: field('computers'),
    faction: field('faction'),
  }
  return {
    panel,
    summary: elementIn(panel, '[data-ui-accordion-summary]'),
    count: elementIn(panel, '[role=status]'),
    fields,
    selects: createMaterialSelects(panel),
  }
}
function optionsFor(values) {
  return values.map((value) => [value, value])
}
function setOptions(select, label, defaultLabel, options) {
  const key = JSON.stringify([label, defaultLabel, options])
  if (select.dataset.options === key) return
  const selected = select.value
  select.dataset.options = key
  required(select.previousElementSibling, 'filter label').textContent = label
  select.replaceChildren(
    new Option(defaultLabel, ''),
    ...options.map(([value, text]) => new Option(String(text), String(value))),
  )
  select.value = options.some(([value]) => String(value) === selected)
    ? selected
    : ''
}
export function fillFields(
  { size, players, humans, computers, faction },
  maps,
  translate,
) {
  const fill = (select, label, options) =>
    setOptions(select, label, translate('Any', 'Indifférent'), options)
  fill(size, translate('Size', 'Taille'), optionsFor(sizeChoices(maps)))
  fill(
    players,
    translate('Players', 'Joueurs'),
    optionsFor(playerChoices(maps)),
  )
  fill(humans, translate('Humans', 'Humains'), optionsFor(humanChoices(maps)))
  fill(
    computers,
    translate('Computers', 'Ordinateurs'),
    optionsFor(computerChoices(maps)),
  )
  fill(faction, 'Faction', [
    ['choice', translate('Choice', 'Au choix')],
    ['fixed', translate('Fixed', 'Imposée')],
  ])
}
export function showCount({ summary, count, fields }, translate, visible) {
  const active = Object.values(fields).filter((select) => select.value).length
  elementIn(summary, '[data-ui-accordion-label]').textContent =
    translate('Filters', 'Filtres') + (active ? ` (${active})` : '')
  const word = translate('map', 'carte')
  count.textContent = `${visible} ${word}${visible === 1 ? '' : 's'}`
  return active
}
