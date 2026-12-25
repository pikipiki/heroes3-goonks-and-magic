import { elementIn } from './online-lobby-panel.mjs'
import { translate } from './online-lobby-state.mjs'
import { onlineRoomButton } from './online-room-entry.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import { mountScenarioFilters } from './scenario-filters.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { isVisibleScenario, scenarioTitle } from './scenario-title.mjs'
import { renderMarkup } from './ui/material-components.mjs'
function showSelectedPreview(list, matches, selected) {
  const index = matches.findIndex(({ map }) => map.index === selected)
  const row = list.children[index]
  if (!row || row.querySelector('img')) return
  const image = document.createElement('img')
  image.width = image.height = 80
  row.prepend(image)
  showScenarioPreview(image, matches[index]?.map.path)
}
const offeredScenarios = ({ state }) =>
  (state.onlineScenarios || []).filter(isVisibleScenario).map((map) => ({
    ...map,
    humans: state.onlineRoomLimit,
    castleChoices: map.humanCastleChoices,
  }))
export function createScenarioList(session, view) {
  let filters
  function rowMarkup(map, french) {
    return onlineRoomButton(scenarioTitle(map.name), 'choose-scenario', {
      details: scenarioDetails(map, french),
      id: String(map.index),
      pressed: map.index === session.state.onlineScenarioIndex,
      disabled: Boolean(session.sending),
    })
  }
  function updateRows(list, scenarios) {
    const french = getLanguage() === 'fr'
    const markup = scenarios.map((map) => rowMarkup(map, french)).join('')
    if (markup === list.dataset.markup) return
    list.dataset.markup = markup
    let stable = false
    const entries = scenarios.map((map) => ({
      name: scenarioTitle(map.name),
      map,
    }))
    required(filters, 'online scenario filters').update(entries, {
      french,
      show(matches) {
        const rows = matches.map(({ map }) => rowMarkup(map, french)).join('')
        renderMarkup(list, rows, { stable })
        stable = true
        showSelectedPreview(list, matches, session.state.onlineScenarioIndex)
      },
    })
  }
  return {
    forget() {
      filters = undefined
    },
    render(body) {
      if (!body.querySelector('[data-online-scenario-search]')) {
        view.write(
          body,
          `<label>${translate('Search maps', 'Chercher une carte')}<input type="search" data-online-scenario-search></label>
          <div class="online-list" data-online-scenarios></div>`,
        )
        filters = mountScenarioFilters(body)
      }
      const mapsLoading = Boolean(session.state.mapsLoading)
      const scenarios = offeredScenarios(session)
      const list = elementIn(body, '[data-online-scenarios]')
      required(filters, 'online scenario filters').setCatalogueLoading(
        mapsLoading && !scenarios.length,
      )
      updateRows(list, scenarios)
      view.updateNotice(
        body,
        'data-online-scenario-loading role="status"',
        mapsLoading
          ? translate('Loading scenarios…', 'Chargement des scénarios…')
          : '',
      )
    },
  }
}
