import { createUIElement } from './ui/material-components.mjs'
export function removeScenarioControls({ session }) {
  if (!session.scenario) return
  session.scenario.chooser.remove()
  session.scenario.start.remove()
  session.scenario = undefined
}
function createControls({ join, translate, render }) {
  const chooser = document.createElement('label')
  const select = document.createElement('select')
  const start = createUIElement('button')
  chooser.append(
    translate('Hosted match scenario', 'Scénario de la partie dédiée'),
    select,
  )
  start.type = 'button'
  start.textContent = translate(
    'Start with this scenario',
    'Lancer avec ce scénario',
  )
  select.addEventListener('change', render)
  join.status.before(chooser, start)
  return { chooser, select, start }
}
export function showScenarioControls(lobby, scenarios, remembered) {
  const controls = (lobby.session.scenario ??= createControls(lobby))
  controls.remembered = remembered
  controls.select.replaceChildren(
    ...scenarios.map(({ name, id: value }) => new Option(name, value)),
  )
}
