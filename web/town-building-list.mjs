import { getLanguage } from './locale-state.mjs'
import {
  categories,
  category,
  constructionReason,
  displayName,
  isGrail,
  turnReason,
} from './town-building-model.mjs'
import { buildingFunctionSummary } from './town-building-summary.mjs'
import { escapeUI, uiText } from './ui/primitives.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'
const categoryLabels = {
  Magie: 'Magic',
  Défenses: 'Defenses',
  Économie: 'Economy',
  Recrutement: 'Recruitment',
  Spéciaux: 'Special',
}
const count = (label, amount) =>
  `${label} <span class="building-count">${amount}</span>`
function captionMarkup(artwork, state, building) {
  if (building.built) {
    const variants = building.variants?.length ?? 0
    return variants > 1 ? `<small>${variants} variantes</small>` : ''
  }
  return building.allowed
    ? artwork.cost(state, building)
    : `<small>${escapeUI(constructionReason(building))}</small>`
}
function tileMarkup(artwork, state, building) {
  const summary = buildingFunctionSummary(
    building,
    state.townFaction,
    getLanguage(),
  )
  return `<button type="button" class="building-tile" data-building-id="${building.id}">${artwork.picture(state, building)}
      <strong>${escapeUI(displayName(building))}</strong>
      <span class="building-summary">${escapeUI(summary)}</span>
      ${captionMarkup(artwork, state, building)}</button>`
}
function groupMarkup(artwork, state, label, buildings) {
  if (!buildings.length) return ''
  const tiles = buildings.map((item) => tileMarkup(artwork, state, item))
  return `<section class="building-group"><h3>${count(label, buildings.length)}</h3>
      <div class="building-cards">${tiles.join('')}</div></section>`
}
function tabsMarkup(tab, builtCount, total) {
  const item = (key, html) => ({
    html,
    selected: tab === key,
    attributes: `id="building-tab-${key}" aria-controls="construction-building-list" data-building-tab="${key}"`,
  })
  return verticalTabsMarkup({
    className: 'building-tabs',
    label: uiText('Building status', 'État des bâtiments'),
    landscapeOnly: true,
    indicatorSide: 'left',
    items: [
      item(
        'unbuilt',
        count(uiText('To build', 'À construire'), total - builtCount),
      ),
      item('built', count(uiText('Built', 'Construits'), builtCount)),
    ],
  })
}
function filterMarkup(filter) {
  const labelOf = (value) =>
    value ? uiText(categoryLabels[value], value) : uiText('All', 'Toutes')
  const options = ['', ...categories].map(
    (value) =>
      `<option value="${value}" ${value === filter ? 'selected' : ''}>${labelOf(value)}</option>`,
  )
  return `<label class="building-category-filter"><select data-building-category aria-label="${uiText('Building category', 'Catégorie de bâtiment')}">${options.join('')}</select></label>`
}
function emptyMessage({ filter, tab }) {
  if (filter)
    return uiText(
      'No buildings in this category.',
      'Aucun bâtiment dans cette catégorie.',
    )
  return tab === 'built'
    ? uiText('No buildings constructed yet.', 'Aucun bâtiment construit.')
    : uiText(
        'All buildings are already constructed.',
        'Tous les bâtiments sont déjà construits.',
      )
}
export function buildingListMarkup(artwork, view, state, buildings) {
  const { tab, filter, lockedOpen } = view
  const group = (label, items) => groupMarkup(artwork, state, label, items)
  const visible = buildings.filter(
    (building) =>
      Boolean(building.built) === (tab === 'built') &&
      (!filter || category(building) === filter),
  )
  const builtCount = buildings.filter(({ built }) => built).length
  const isAvailable = ({ allowed }) =>
    tab === 'unbuilt' && state.turn && allowed
  const available = visible.filter(isAvailable)
  const other = visible.filter((building) => !isAvailable(building))
  const grouped = categories
    .map((label) =>
      group(
        label,
        other.filter((building) => category(building) === label),
      ),
    )
    .join('')
  const locked =
    available.length && other.length && !filter
      ? `<details class="building-locked" ${lockedOpen ? 'open' : ''}><summary>${count(uiText('To unlock', 'À débloquer'), other.length)}</summary>${grouped}</details>`
      : grouped
  return `<div class="building-controls">
      ${tabsMarkup(tab, builtCount, buildings.length)}
      ${filterMarkup(filter)}
      ${buildings.some(isGrail) ? '<button type="button" data-building-grail>Graal</button>' : ''}
     </div><div class="building-list" id="construction-building-list" role="tabpanel" aria-labelledby="building-tab-${tab}" tabindex="0">
      ${tab === 'unbuilt' && !state.turn ? `<p>${turnReason()}</p>` : ''}
      ${group(uiText('Available now', 'Disponibles maintenant'), available)}
      ${locked}
      ${visible.length ? '' : `<p>${emptyMessage(view)}</p>`}
     </div>`
}
