import { getLanguage } from './locale-state.mjs'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import {
  categories,
  category,
  constructionReason,
  displayName,
  isGrail,
  turnReason,
} from './town-building-model.mjs'
import type {
  BuildingCard,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'
import { buildingFunctionSummary } from './town-building-summary.mjs'
import { escapeUI, uiText } from './ui/primitives.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

const categoryLabels: Readonly<Record<string, string>> = {
  Magie: 'Magic',
  Défenses: 'Defenses',
  Économie: 'Economy',
  Recrutement: 'Recruitment',
  Spéciaux: 'Special',
}

const count = (label: string, amount: number) =>
  `${label} <span class="building-count">${amount}</span>`

function captionMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: BuildingCard,
) {
  if (building.built) {
    const variants = building.variants?.length ?? 0

    return variants > 1 ? `<small>${variants} variantes</small>` : ''
  }

  return building.allowed
    ? artwork.cost(state, building)
    : `<small>${escapeUI(constructionReason(building))}</small>`
}

function tileMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: BuildingCard,
) {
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

function groupMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  label: string,
  buildings: readonly BuildingCard[],
) {
  if (!buildings.length) return ''

  const tiles = buildings.map((item) => tileMarkup(artwork, state, item))

  return `<section class="building-group"><h3>${count(label, buildings.length)}</h3>
      <div class="building-cards">${tiles.join('')}</div></section>`
}

function tabsMarkup(tab: string, builtCount: number, total: number) {
  const item = (key: string, html: string) => ({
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

function filterMarkup(filter: string) {
  const labelOf = (value: string) =>
    value ? uiText(categoryLabels[value], value) : uiText('All', 'Toutes')

  const options = ['', ...categories].map(
    (value) =>
      `<option value="${value}" ${value === filter ? 'selected' : ''}>${labelOf(value)}</option>`,
  )

  return `<label class="building-category-filter"><select data-building-category aria-label="${uiText('Building category', 'Catégorie de bâtiment')}">${options.join('')}</select></label>`
}

function emptyMessage({ filter, tab }: ConstructionView) {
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

export function buildingListMarkup(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  buildings: readonly BuildingCard[],
): string {
  const { tab, filter, lockedOpen } = view

  const group = (label: string, items: readonly BuildingCard[]) =>
    groupMarkup(artwork, state, label, items)

  const visible = buildings.filter(
    (building) =>
      Boolean(building.built) === (tab === 'built') &&
      (!filter || category(building) === filter),
  )
  const builtCount = buildings.filter(({ built }) => built).length

  const isAvailable = ({ allowed }: BuildingCard) =>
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
