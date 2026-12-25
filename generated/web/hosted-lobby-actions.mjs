import { toggleAlerts, refreshAlerts } from './hosted-alerts.mjs'
import { askDeletion, deleteSelected } from './hosted-deletion.mjs'
import { joinMatch } from './hosted-join.mjs'
import { normalizeSeatCode } from './hosted-seats.mjs'
import { removeScenarioControls } from './hosted-scenario-controls.mjs'
export function changeCode(lobby, value) {
  removeScenarioControls(lobby)
  lobby.join.status.textContent = ''
  if (normalizeSeatCode(value)) {
    lobby.session.codeKind = 'personal'
  }
  lobby.render()
}
function chooseContent(lobby, { dataset }) {
  const { session, join, seats } = lobby
  const { savedId } = dataset
  if (savedId === undefined) {
    return false
  }
  session.saved = seats.list().find(({ matchId }) => matchId === savedId)
  join.clearCode()
  if (session.saved) lobby.showMode('saved')
  return true
}
function forgetSaved(lobby) {
  const { session, seats, join, translate } = lobby
  seats.forget(session.saved)
  session.saved = seats.list()[0]
  lobby.showMode('saved-list')
  join.status.textContent = translate(
    'Saved code removed from this device.',
    'Code effacé sur cet appareil.',
  )
  void refreshAlerts(lobby)
}
function createCommands(lobby, device) {
  const { session, actions, deletion, join } = lobby
  return new Map([
    [actions.remove, () => askDeletion(lobby)],
    [
      deletion.cancel,
      () => {
        if (!session.pending) deletion.dialog.close()
      },
    ],
    [deletion.confirm, () => void deleteSelected(lobby)],
    [
      actions.resume,
      () => {
        if (session.saved) void joinMatch(lobby, { remembered: session.saved })
      },
    ],
    [actions.personalCode.button, () => void actions.personalCode.copy()],
    [actions.forget, () => forgetSaved(lobby)],
    [join.alerts, () => toggleAlerts(lobby, device)],
  ])
}
export function createActivation(lobby, device, create) {
  const { session, modes, join } = lobby
  const commands = createCommands(lobby, device)
  return (button) => {
    if (button === modes.libraryMode) {
      lobby.showMode('saved-list')
      return true
    }
    if (button === modes.joinMode) {
      join.clearCode()
      lobby.showMode('join')
      return true
    }
    if (chooseContent(lobby, button)) return true
    if (button === modes.creation?.button) lobby.showMode('create')
    if (create?.(button)) return true
    const { scenario } = session
    if (scenario && button === scenario.start) {
      const { select, remembered } = scenario
      void joinMatch(lobby, { scenario: select.value, remembered })
      return true
    }
    const command = commands.get(button)
    command?.()
    return Boolean(command)
  }
}
