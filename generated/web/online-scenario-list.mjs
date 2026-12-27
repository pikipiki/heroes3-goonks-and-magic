import { elementIn } from './online-lobby-panel.mjs'
import { translate } from './online-lobby-state.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import { mountScenarioFilters } from './scenario-filters.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { isVisibleScenario, scenarioTitle } from './scenario-title.mjs'
import {
  disposeMaterialRoot,
  showOnlineScenarioRows,
} from './ui/mui-runtime.mjs'
const offeredScenarios = ({ state }) =>
  (state.onlineScenarios || []).filter(isVisibleScenario).map((map) => ({
    ...map,
    humans: state.onlineRoomLimit,
    castleChoices: map.humanCastleChoices,
  }))
function rowView(session, map, french, previewSelected) {
  const identifier = map.index
  const name = scenarioTitle(map.name)
  const details = scenarioDetails(map, french)
  const selected = identifier === session.state.onlineScenarioIndex
  const disabled = Boolean(session.sending)
  const previewPath = map.path
  return {
    identifier,
    name,
    details,
    selected,
    disabled,
    previewPath,
    previewSelected,
  }
}
export function createScenarioList(session, view) {
  let filters
  let lastList
  let lastSignature
  function updateRows(list, scenarios) {
    const french = getLanguage() === 'fr'
    const options = scenarios.map((map) => rowView(session, map, french, false))
    const signature = JSON.stringify(options)
    const unchanged = lastList === list && lastSignature === signature
    if (unchanged) {
      return
    }
    lastList = list
    lastSignature = signature
    let stable = false
    const entries = scenarios.map((map) => ({
      name: scenarioTitle(map.name),
      map,
    }))
    required(filters, 'online scenario filters').update(entries, {
      french,
      show(matches) {
        const selected = matches.findIndex(
          ({ map }) => map.index === session.state.onlineScenarioIndex,
        )
        const rows = matches.map(({ map }, position) =>
          rowView(session, map, french, position === selected),
        )
        if (!stable) {
          disposeMaterialRoot(list, false)
        }
        showOnlineScenarioRows(list, rows, showScenarioPreview)
        stable = true
      },
    })
  }
  return {
    forget() {
      filters = undefined
      lastList = undefined
      lastSignature = undefined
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
