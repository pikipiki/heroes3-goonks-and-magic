import { required } from './required-value.mjs'
import { scenarioSize } from './scenario-details.mjs'
import {
  createMaterialSelects,
  renderMarkup,
} from './ui/material-components.mjs'
const standardSizes = ['S', 'M', 'L', 'XL', 'H', 'XH', 'G']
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
const isWhole = (value) => Number.isInteger(value)
const countsFor = ({ humanCounts, humans }) =>
  humanCounts ?? (isWhole(humans) ? [humans] : [])
const computersFor = (map, humans) => (map.players ?? NaN) - humans
export function humansFor(map, { humans, computers }) {
  return countsFor(map).find(
    (value) =>
      (!humans.value || Number(humans.value) === value) &&
      (!computers.value ||
        Number(computers.value) === computersFor(map, value)),
  )
}
function factionKind({ castleChoices = NaN }) {
  if (castleChoices > 0) return 'choice'
  return castleChoices === 0 ? 'fixed' : ''
}
export const fitsFields = (
  map,
  { size, players, humans, computers, faction },
  humanCount,
) =>
  (!size.value || size.value === scenarioSize(map)) &&
  (!players.value || Number(players.value) === map.players) &&
  ((!humans.value && !computers.value) || humanCount !== undefined) &&
  (!faction.value || faction.value === factionKind(map))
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
const countOptions = (values) =>
  [...new Set(values.filter(isWhole))]
    .sort((first, second) => first - second)
    .map((value) => [value, value])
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
  const sizes = [...new Set(maps.map(scenarioSize).filter(Boolean))]
  const ordered = standardSizes
    .filter((value) => sizes.includes(value))
    .concat(sizes.filter((value) => !standardSizes.includes(value)))
  const fill = (select, label, options) =>
    setOptions(select, label, translate('Any', 'Indifférent'), options)
  fill(
    size,
    translate('Size', 'Taille'),
    ordered.map((value) => [value, value]),
  )
  fill(
    players,
    translate('Players', 'Joueurs'),
    countOptions(maps.map((map) => map.players ?? NaN)),
  )
  fill(
    humans,
    translate('Humans', 'Humains'),
    countOptions(maps.flatMap(countsFor)),
  )
  fill(
    computers,
    translate('Computers', 'Ordinateurs'),
    countOptions(
      maps.flatMap((map) =>
        countsFor(map).map((value) => computersFor(map, value)),
      ),
    ),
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
