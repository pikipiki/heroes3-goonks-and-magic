import { closestTarget } from './closest-target.mjs'
import {
  choiceTitle,
  elementIn,
  isFaction,
  optionsOf,
  soloMapMetadata,
  type ChangeChoice,
  type LobbyChoiceState,
  type LobbyControls,
  type LobbyMap,
  type LobbyOption,
} from './lobby-choice-source.mjs'
import type { createFactionArtwork } from './lobby-faction-cards.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import {
  mountScenarioFilters,
  type ScenarioEntry,
} from './scenario-filters.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import {
  detachUIPanel,
  escapeUI,
  renderMarkup,
  setClickHandler,
  useScreenComponents,
} from './ui/material-components.mjs'

interface PickerEntry extends ScenarioEntry {
  readonly option: LobbyOption
  readonly map: Partial<LobbyMap>
}

interface PickerOptions {
  readonly menu: Element
  readonly controls: LobbyControls
  readonly artwork: ReturnType<typeof createFactionArtwork>
  readonly getState: () => LobbyChoiceState
  readonly change: ChangeChoice
}

interface PendingOpening {
  readonly select: HTMLSelectElement
  readonly button: Element
}

interface Actions {
  readonly close: () => void
  readonly choose: (value: string) => void
  readonly forgetSource: () => void
}

type RowMarkup = (entry: PickerEntry) => string

const dialogMarkup =
  '<header><h2 id="lobby-picker-title" tabindex="-1"></h2><button type="button" data-picker-close aria-label="Close choices">✕</button></header><div class="lobby-picker-content"><div class="lobby-picker-grid" role="group"></div></div><footer><button type="button" data-picker-back>← Back</button></footer>'

const rowStart = ({ value }: LobbyOption, attributes: string) =>
  `<button type="button" data-choice-value="${escapeUI(value)}" ${attributes}>`

function mapRow({ option, map }: PickerEntry, french: boolean) {
  const details = scenarioDetails(map, french)
  const metadata = details
    ? `<small class="lobby-map-meta">${escapeUI(details)}</small>`
    : ''

  return `${rowStart(option, ` ${option.disabled ? 'disabled' : ''}`)}<img src="./web/h3-theme/adventure-map.svg" alt=""><span class="lobby-choice-copy"><span class="lobby-choice-name" translate="no">${escapeUI(option.label)}</span>${metadata}</span></button>`
}

function factionRow(option: LobbyOption, selected: boolean, art: string) {
  const attributes = `aria-pressed="${selected}" ${option.disabled ? 'disabled' : ''}`

  return `${rowStart(option, attributes)}${art}<span class="lobby-choice-name">${escapeUI(option.label)}</span><span class="lobby-choice-check" aria-hidden="true">${selected ? '✓' : ''}</span></button>`
}

function entriesOf(
  select: HTMLSelectElement,
  state: LobbyChoiceState,
  isMap: boolean,
) {
  const maps = new Map(
    (isMap ? (state.maps ?? []) : []).map((map) => [
      String(map.index),
      soloMapMetadata(map, state),
    ]),
  )

  return optionsOf(select).map((option): PickerEntry => ({
    option,
    name: option.label,
    map: maps.get(option.value) ?? {},
  }))
}

function createRowList(grid: Element, rowMarkup: RowMarkup, isMap: boolean) {
  let stable = false

  return (matches: readonly PickerEntry[]) => {
    renderMarkup(grid, matches.map(rowMarkup).join(''), { stable })
    stable = true
    if (!isMap) return

    matches.forEach(({ map }, index) =>
      showScenarioPreview(
        grid.children[index]?.querySelector('img'),
        map.path,
        { catalogueOnly: true },
      ),
    )
  }
}

function mountDialog(menu: Element, { close, choose, forgetSource }: Actions) {
  const dialog = document.createElement('dialog')
  dialog.className = 'lobby-picker'
  useScreenComponents(dialog)
  dialog.setAttribute('aria-labelledby', 'lobby-picker-title')
  renderMarkup(dialog, dialogMarkup)
  menu.append(dialog)
  setClickHandler(elementIn(dialog, '[data-picker-close]'), close)
  setClickHandler(elementIn(dialog, '[data-picker-back]'), close)
  dialog.addEventListener('cancel', forgetSource)
  const search = document.createElement('label')
  search.className = 'lobby-picker-search'
  renderMarkup(
    search,
    'Search<input type="search" aria-label="Search choices" placeholder="Search…">',
  )
  const content = elementIn(dialog, '.lobby-picker-content')
  const grid = elementIn(dialog, '.lobby-picker-grid')
  content.prepend(search)
  const filters = mountScenarioFilters<PickerEntry>(dialog)
  setClickHandler(grid, (event) => {
    const button = closestTarget<HTMLButtonElement>(
      event,
      '[data-choice-value]',
    )
    const value = button?.dataset.choiceValue
    if (value !== undefined && !button?.disabled) choose(value)
  })

  return { dialog, search, content, grid, filters }
}

type PickerDialog = ReturnType<typeof mountDialog>

function labelDialog(
  { dialog, search, content, grid }: PickerDialog,
  select: HTMLSelectElement,
  mode: string | undefined,
) {
  const title = choiceTitle(select, mode)
  dialog.dataset.kind = isFaction(select) ? 'castle' : 'map'
  elementIn(dialog, 'h2').textContent = title
  grid.setAttribute('aria-label', title)
  if (isFaction(select)) detachUIPanel(search, content)
  else content.prepend(search)
}

function showDialog({ dialog, content, grid }: PickerDialog, isMap: boolean) {
  dialog.showModal()
  content.scrollTop = 0
  if (isMap) {
    elementIn<HTMLElement>(dialog, 'h2').focus({ preventScroll: true })

    return
  }

  const active = grid.querySelector<HTMLElement>(
    '[data-choice-value][aria-pressed=true]',
  )
  active?.focus({ preventScroll: true })
  active?.scrollIntoView({ block: 'nearest' })
}

function fillDialog(
  { grid, filters }: PickerDialog,
  select: HTMLSelectElement,
  state: LobbyChoiceState,
  artwork: PickerOptions['artwork'],
) {
  const isMap = !isFaction(select) && state.mode === 'lobby'
  const french = getLanguage() === 'fr'

  const rowMarkup: RowMarkup = (entry) =>
    isFaction(select)
      ? factionRow(
          entry.option,
          entry.option.value === select.value,
          artwork.markup(select, entry.option.value),
        )
      : mapRow(entry, french)

  const show = createRowList(grid, rowMarkup, isMap)
  const entries = entriesOf(select, state, isMap)
  filters.update(entries, { french, enabled: isMap, show })

  return { isMap, redraw: () => show(entries) }
}

function createOpening() {
  let pending: PendingOpening | null = null

  return {
    isFor: (select: Element) => pending?.select === select,
    isCurrent: (opening: PendingOpening) => pending === opening,
    start(opening: PendingOpening) {
      pending = opening
      opening.button.setAttribute('aria-busy', 'true')
    },
    cancel() {
      pending?.button.removeAttribute('aria-busy')
      pending = null
    },
  }
}

export function createChoicePicker({
  menu,
  controls,
  artwork,
  getState,
  change,
}: PickerOptions) {
  const opening = createOpening()
  let picker: PickerDialog | undefined
  let source: HTMLSelectElement | null = null

  function forgetSource() {
    source = null
  }

  function close() {
    picker?.dialog.close()
    forgetSource()
  }

  function choose(value: string) {
    if (!source) return

    const selected = source
    close()
    change(selected, value)
  }

  function preparePicker(select: HTMLSelectElement) {
    const current = picker?.dialog.isConnected
      ? picker
      : mountDialog(menu, { close, choose, forgetSource })
    picker = current
    labelDialog(current, select, getState().mode)
    artwork.forgetMissing()

    return { current, ...fillDialog(current, select, getState(), artwork) }
  }

  async function openFaction(select: HTMLSelectElement) {
    const button = elementIn(
      required(controls.get(select), 'lobby faction control').host,
      'button',
    )
    const attempt = { select, button }
    opening.start(attempt)
    const { current, redraw } = preparePicker(select)
    const complete = await artwork.decode(current.grid)
    if (!opening.isCurrent(attempt)) return

    if (!complete) redraw()

    opening.cancel()
    const { mode } = getState()
    if (!select.isConnected || !button.isConnected) return

    if (select.disabled || mode !== 'lobby') return

    source = select
    showDialog(current, false)
  }

  return {
    close,
    cancelOpening: opening.cancel,
    get isOpen() {
      return Boolean(picker?.dialog.open)
    },
    forget(select: HTMLSelectElement) {
      if (source === select) close()

      if (opening.isFor(select)) opening.cancel()
    },
    open(select: HTMLSelectElement) {
      if (select.disabled || opening.isFor(select)) return

      opening.cancel()
      if (isFaction(select)) {
        void openFaction(select)

        return
      }

      const { current, isMap } = preparePicker(select)
      source = select
      showDialog(current, isMap)
    },
  }
}
