import { closestTarget } from './closest-target.mjs'
import {
  choiceTitle,
  elementIn,
  isFaction,
  optionsOf,
  soloMapMetadata,
} from './lobby-choice-source.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import { mountScenarioFilters } from './scenario-filters.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import {
  detachUIPanel,
  escapeUI,
  renderMarkup,
  setClickHandler,
  useScreenComponents,
} from './ui/material-components.mjs'
const dialogMarkup =
  '<header><h2 id="lobby-picker-title" tabindex="-1"></h2><button type="button" data-picker-close aria-label="Close choices">✕</button></header><div class="lobby-picker-content"><div class="lobby-picker-grid" role="group"></div></div><footer><button type="button" data-picker-back>← Back</button></footer>'
const rowStart = ({ value }, attributes) =>
  `<button type="button" data-choice-value="${escapeUI(value)}" ${attributes}>`
function mapRow({ option, map }, french) {
  const details = scenarioDetails(map, french)
  const metadata = details
    ? `<small class="lobby-map-meta">${escapeUI(details)}</small>`
    : ''
  return `${rowStart(option, ` ${option.disabled ? 'disabled' : ''}`)}<img src="./web/h3-theme/adventure-map.svg" alt=""><span class="lobby-choice-copy"><span class="lobby-choice-name" translate="no">${escapeUI(option.label)}</span>${metadata}</span></button>`
}
function factionRow(option, selected, art) {
  const attributes = `aria-pressed="${selected}" ${option.disabled ? 'disabled' : ''}`
  return `${rowStart(option, attributes)}${art}<span class="lobby-choice-name">${escapeUI(option.label)}</span><span class="lobby-choice-check" aria-hidden="true">${selected ? '✓' : ''}</span></button>`
}
function entriesOf(select, state, isMap) {
  const maps = new Map(
    (isMap ? (state.maps ?? []) : []).map((map) => [
      String(map.index),
      soloMapMetadata(map, state),
    ]),
  )
  return optionsOf(select).map((option) => ({
    option,
    name: option.label,
    map: maps.get(option.value) ?? {},
  }))
}
function createRowList(grid, rowMarkup, isMap) {
  let stable = false
  return (matches) => {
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
function mountDialog(menu, { close, choose, forgetSource }) {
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
  const filters = mountScenarioFilters(dialog)
  setClickHandler(grid, (event) => {
    const button = closestTarget(event, '[data-choice-value]')
    const value = button?.dataset.choiceValue
    if (value !== undefined && !button?.disabled) choose(value)
  })
  return { dialog, search, content, grid, filters }
}
function labelDialog({ dialog, search, content, grid }, select, mode) {
  const title = choiceTitle(select, mode)
  dialog.dataset.kind = isFaction(select) ? 'castle' : 'map'
  elementIn(dialog, 'h2').textContent = title
  grid.setAttribute('aria-label', title)
  if (isFaction(select)) detachUIPanel(search, content)
  else content.prepend(search)
}
function showDialog({ dialog, content, grid }, isMap) {
  dialog.showModal()
  content.scrollTop = 0
  if (isMap) {
    elementIn(dialog, 'h2').focus({ preventScroll: true })
    return
  }
  const active = grid.querySelector('[data-choice-value][aria-pressed=true]')
  active?.focus({ preventScroll: true })
  active?.scrollIntoView({ block: 'nearest' })
}
function fillDialog({ grid, filters }, select, state, artwork) {
  const isMap = !isFaction(select) && state.mode === 'lobby'
  const french = getLanguage() === 'fr'
  const rowMarkup = (entry) =>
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
  let pending = null
  return {
    isFor: (select) => pending?.select === select,
    isCurrent: (opening) => pending === opening,
    start(opening) {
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
}) {
  const opening = createOpening()
  let picker
  let source = null
  function forgetSource() {
    source = null
  }
  function close() {
    picker?.dialog.close()
    forgetSource()
  }
  function choose(value) {
    if (!source) return
    const selected = source
    close()
    change(selected, value)
  }
  function preparePicker(select) {
    const current = picker?.dialog.isConnected
      ? picker
      : mountDialog(menu, { close, choose, forgetSource })
    picker = current
    labelDialog(current, select, getState().mode)
    artwork.forgetMissing()
    return { current, ...fillDialog(current, select, getState(), artwork) }
  }
  async function openFaction(select) {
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
    forget(select) {
      if (source === select) close()
      if (opening.isFor(select)) opening.cancel()
    },
    open(select) {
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
