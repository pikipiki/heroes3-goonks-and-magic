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
import type {
  FilterName,
  FilterValues,
  ScenarioMap,
} from './scenario-matching.types.mjs'

export type { ScenarioMap } from './scenario-matching.types.mjs'

export type FieldValues = Readonly<
  Record<FilterName, { readonly value: string }>
>
type Fields = Readonly<Record<FilterName, HTMLSelectElement>>
export type Translate = (english: string, french: string) => string
type FieldOption = readonly [value: string | number, text: string | number]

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

function valuesOf({
  size,
  players,
  humans,
  computers,
  faction,
}: FieldValues): FilterValues {
  return {
    size: size.value,
    players: players.value,
    humans: humans.value,
    computers: computers.value,
    faction: faction.value,
  }
}

export function humansFor(
  map: ScenarioMap,
  fields: FieldValues,
): number | undefined {
  return humansForValues(map, valuesOf(fields))
}

export function fitsFields(
  map: ScenarioMap,
  fields: FieldValues,
  humanCount: number | undefined,
): boolean {
  return fitsFilters(map, valuesOf(fields), humanCount)
}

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

  const field = (name: FilterName) =>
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

function optionsFor(values: readonly FieldOption[0][]): FieldOption[] {
  return values.map((value) => [value, value])
}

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
  const fill = (
    select: HTMLSelectElement,
    label: string,
    options: readonly FieldOption[],
  ) => setOptions(select, label, translate('Any', 'Indifférent'), options)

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
