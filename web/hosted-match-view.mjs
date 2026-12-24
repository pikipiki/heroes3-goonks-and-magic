import { scenarioMetadata } from './hosted-match-catalogue.mjs'
import { playerBreakdown, scenarioDetails } from './scenario-details.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { detachUIPanel } from './ui/material-components.mjs'
export function showStage({ session, form }, next) {
  const { stage } = session
  if (stage === next) return
  if (stage) detachUIPanel(stage, form.section)
  session.stage = next
  form.status.before(next)
}
function renderRoster({ session, form, castles, french }) {
  const { roster, submit, players, rosterCount, mapDetails } = form
  const { selected } = session
  if (!selected) {
    detachUIPanel(roster, form.form)
    return
  }
  if (!roster.parentNode) submit.before(roster)
  const humans = castles.humanSeats.length
  const computers = Number(players.value) - humans
  rosterCount.textContent = playerBreakdown(humans, computers, french)
  mapDetails.textContent = scenarioDetails(
    scenarioMetadata(selected, humans),
    french,
  )
}
export function render(context) {
  const { session, form, castles } = context
  const { players, cheats, timer, map, submit } = form
  const { pending, selected } = session
  for (const control of [players, cheats, timer, map])
    control.disabled = pending
  submit.disabled = pending || !selected
  castles.setPending(pending)
  renderRoster(context)
}
export function showCastles(context) {
  const { session, form, castles, translate } = context
  const { selected } = session
  showScenarioPreview(form.map.querySelector('img'), selected?.id)
  form.mapName.textContent = selected
    ? scenarioTitle(selected.name)
    : translate('Choose a map', 'Choisir une carte')
  if (!selected) form.mapDetails.textContent = ''
  castles.update(selected)
  render(context)
}
