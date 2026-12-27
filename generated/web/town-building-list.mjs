import { categories, isGrail } from './town-building-model.mjs'
import { uiText } from './ui/primitives.mjs'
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
export function buildingListMarkup(view, buildings) {
  const { tab, filter } = view
  const builtCount = buildings.filter(({ built }) => built).length
  return `<div class="building-controls">
      ${tabsMarkup(tab, builtCount, buildings.length)}
      ${filterMarkup(filter)}
      ${buildings.some(isGrail) ? '<button type="button" data-building-grail>Graal</button>' : ''}
     </div><div class="building-list" id="construction-building-list" role="tabpanel" aria-labelledby="building-tab-${tab}" tabindex="0"></div>`
}
