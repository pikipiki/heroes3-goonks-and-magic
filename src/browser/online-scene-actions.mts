import type { OnlineLobbyState } from './online-lobby-state.mjs'
import type { SceneAction, Wording } from './scene-action.mjs'

const back: SceneAction = { action: 'back', label: '↩ Back' }

function entryActions(
  state: OnlineLobbyState,
  wording: Wording,
): readonly SceneAction[] {
  const create: SceneAction = {
    action: 'online-create',
    label: wording('Créer une partie', 'Create game'),
    primary: !state.onlineInvitation,
  }
  const invitation: SceneAction = {
    action: 'online-invitation',
    label:
      wording('Invitation de ', 'Invitation from ') + state.onlineInvitation,
    primary: true,
  }

  return [
    ...(state.onlineCanCreate ? [create] : []),
    ...(state.onlineInvitation ? [invitation] : []),
    back,
  ]
}

function scenarioActions(
  state: OnlineLobbyState,
  wording: Wording,
): readonly SceneAction[] {
  const minutes = state.onlineTurnMinutes || 0
  const duration = minutes ? `${minutes} min` : wording('désactivé', 'off')

  return [
    {
      action: 'online-scenario',
      label: wording('Choisir un scénario', 'Choose a scenario'),
      disabled: !state.onlineRoomLimit,
    },
    {
      action: 'online-timer',
      label: `${wording('Chrono', 'Turn timer')} · ${duration}`,
      disabled: !state.selectedMap,
    },
  ]
}

function savedGameActions(
  state: OnlineLobbyState,
  wording: Wording,
): readonly SceneAction[] {
  if (!state.onlineSaveAvailable) return []

  return [
    {
      action: 'online-save',
      label: wording('Dernière partie en ligne', 'Last online save'),
    },
  ]
}

function matchActions(
  state: OnlineLobbyState,
  wording: Wording,
): readonly SceneAction[] {
  if (!state.onlineHost) return [back]

  const loading = !!state.onlineLoading
  const choices = loading ? savedGameActions : scenarioActions

  return [
    ...choices(state, wording),
    {
      action: 'begin',
      label: loading
        ? wording('Reprendre', 'Resume game')
        : wording('Commencer', 'Start game'),
      primary: true,
      disabled: !state.selectedMap || (loading && !state.onlineCanResume),
    },
    back,
  ]
}

export function onlineActions(
  state: OnlineLobbyState,
  wording: Wording,
): readonly SceneAction[] | null {
  if (state.onlineCanCreate || state.onlineInvitation)
    return entryActions(state, wording)

  return state.onlineMatch ? matchActions(state, wording) : null
}
