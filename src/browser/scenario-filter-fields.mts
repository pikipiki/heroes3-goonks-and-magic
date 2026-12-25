import { required } from './required-value.mjs'
import { scenarioSize } from './scenario-details.mjs'
import {
  createMaterialSelects,
  renderMarkup,
} from './ui/material-components.mjs'

export interface ScenarioMap {
  readonly width?: number | undefined
  readonly height?: number | undefined
  readonly players?: number | undefined
  readonly castleChoices?: number | undefined
  readonly humans?: number | undefined
  readonly humanCounts?: readonly number[] | undefined
}

type FieldName = 'size' | 'players' | 'humans' | 'computers' | 'faction'
export type FieldValues = Readonly<
  Record<FieldName, { readonly value: string }>
>
type Fields = Readonly<Record<FieldName, HTMLSelectElement>>
export type Translate = (english: string, french: string) => string
type FieldOption = readonly [value: string | number, text: string | number]

const standardSizes = ['S', 'M', 'L', 'XL', 'H', 'XH', 'G']

const inactiveField = { value: '' }
export const inactiveFields: FieldValues = {
  size: inactiveField,
  players: inactiveField,
  humans: inactiveField,
  computers: inactiveField,
  faction: inactiveField,
}

const elementIn = <Kind extends Element>(parent: Element, selector: string) =>
  required(parent.querySelector<Kind>(selector), `scenario ${selector}`)

const isWhole = (value: number | undefined): value is number =>
  Number.isInteger(value)

const countsFor = ({ humanCounts, humans }: ScenarioMap) =>
  humanCounts ?? (isWhole(humans) ? [humans] : [])

const computersFor = (map: ScenarioMap, humans: number) =>
  (map.players ?? NaN) - humans

export function humansFor(
  map: ScenarioMap,
  { humans, computers }: FieldValues,
) {
  return countsFor(map).find(
    (value) =>
      (!humans.value || Number(humans.value) === value) &&
      (!computers.value ||
        Number(computers.value) === computersFor(map, value)),
  )
}

function factionKind({ castleChoices = NaN }: ScenarioMap) {
  if (castleChoices > 0) return 'choice'

  return castleChoices === 0 ? 'fixed' : ''
}

export const fitsFields = (
  map: ScenarioMap,
  { size, players, humans, computers, faction }: FieldValues,
  humanCount: number | undefined,
) =>
  (!size.value || size.value === scenarioSize(map)) &&
  (!players.value || Number(players.value) === map.players) &&
  ((!humans.value && !computers.value) || humanCount !== undefined) &&
  (!faction.value || faction.value === factionKind(map))

export function createFilterPanel(search: Element, apply: () => void) {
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

  const field = (name: FieldName) =>
    elementIn<HTMLSelectElement>(panel, `select[data-filter=${name}]`)

  const fields: Fields = {
    size: field('size'),
    players: field('players'),
    humans: field('humans'),
    computers: field('computers'),
    faction: field('faction'),
  }

  return {
    panel,
    summary: elementIn<HTMLElement>(panel, '[data-ui-accordion-summary]'),
    count: elementIn(panel, '[role=status]'),
    fields,
    selects: createMaterialSelects(panel),
  }
}

export type FilterPanel = ReturnType<typeof createFilterPanel>

const countOptions = (values: readonly number[]): FieldOption[] =>
  [...new Set(values.filter(isWhole))]
    .sort((first, second) => first - second)
    .map((value) => [value, value])

function setOptions(
  select: HTMLSelectElement,
  label: string,
  defaultLabel: string,
  options: readonly FieldOption[],
) {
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
  { size, players, humans, computers, faction }: Fields,
  maps: readonly ScenarioMap[],
  translate: Translate,
) {
  const sizes = [...new Set(maps.map(scenarioSize).filter(Boolean))]
  const ordered = standardSizes
    .filter((value) => sizes.includes(value))
    .concat(sizes.filter((value) => !standardSizes.includes(value)))

  const fill = (
    select: HTMLSelectElement,
    label: string,
    options: readonly FieldOption[],
  ) => setOptions(select, label, translate('Any', 'Indifférent'), options)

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

export function showCount(
  { summary, count, fields }: FilterPanel,
  translate: Translate,
  visible: number,
) {
  const active = Object.values(fields).filter((select) => select.value).length
  elementIn(summary, '[data-ui-accordion-label]').textContent =
    translate('Filters', 'Filtres') + (active ? ` (${active})` : '')
  const word = translate('map', 'carte')
  count.textContent = `${visible} ${word}${visible === 1 ? '' : 's'}`

  return active
}
