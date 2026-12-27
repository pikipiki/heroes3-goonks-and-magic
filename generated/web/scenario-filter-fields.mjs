import { required } from './required-value.mjs'
import {
  computerChoices,
  fitsFilters,
  humanChoices,
  humansFor as humansForValues,
  playerChoices,
  sizeChoices,
} from './scenario-matching.mjs'
import { createMaterialSelects } from './ui/material-components.mjs'
import { renderExistingChildren } from './ui/render.mjs'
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
const FILTER_ORDER = ['humans', 'computers', 'size', 'players', 'faction']
function createFilterField(name) {
  const label = document.createElement('label')
  const caption = document.createElement('span')
  const field = document.createElement('select')
  field.dataset.filter = name
  label.append(caption, field)
  return label
}
function mountFilterContents(panel) {
  const disclosure = document.createElement('details')
  disclosure.className = 'scenario-filter-disclosure'
  disclosure.setAttribute('data-ui-accordion', '')
  const summary = document.createElement('summary')
  summary.setAttribute('data-filter-summary', '')
  const fields = document.createElement('div')
  fields.className = 'scenario-filter-fields'
  fields.append(...FILTER_ORDER.map(createFilterField))
  disclosure.append(summary, fields)
  const status = document.createElement('div')
  status.className = 'scenario-filter-status'
  const announcement = document.createElement('span')
  announcement.setAttribute('role', 'status')
  status.append(announcement)
  panel.append(disclosure, status)
  renderExistingChildren(panel)
}
export function createFilterPanel(search, apply) {
  const panel = document.createElement('div')
  panel.className = 'scenario-filters'
  required(search.closest('label'), 'scenario search label').after(panel)
  mountFilterContents(panel)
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
