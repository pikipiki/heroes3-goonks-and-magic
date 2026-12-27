import { getLanguage } from './locale-state.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { renderMaterialNodes } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { OnlineMatchFooterProps } from '../components/online/OnlineMatchFooter/OnlineMatchFooter.types.js'
import type { OnlineMatchRosterProps } from '../components/online/OnlineMatchRoster/OnlineMatchRoster.types.js'
import type { OnlineRoomActionView } from '../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'
import type { OnlineLobbyState } from './online-lobby-state.mjs'
import type {
  MatchCheatsChoice,
  MatchConfiguration,
  MatchFaction,
  MatchFactionChoice,
  MatchPresentation,
} from './online-room-markup.types.mjs'

function rosterView(state: OnlineLobbyState): OnlineMatchRosterProps {
  const language = getLanguage()
  const count = state.onlinePlayerCount || 0
  const limit = state.onlineRoomLimit
  const seats = limit ? `${count}/${limit}` : String(count)
  const rosterLabel = readMessage('onlineRoom.roster', language)
  const heading = `${rosterLabel} · ${seats}`
  const names = state.onlinePlayers?.map((name) => name ?? '') ?? []
  const waitingLabel = readMessage('onlineRoom.waitingForPlayer', language)
  const inviteLabel = readMessage('onlineRoom.invitePlayers', language)

  const roster: OnlineMatchRosterProps = {
    heading,
    names,
    ...(count < 2 ? { waitingLabel } : {}),
    ...(state.onlineHost ? { inviteLabel } : {}),
  }

  return roster
}

function factionView(state: OnlineLobbyState): MatchFactionChoice | undefined {
  const { onlineFactions, onlineRandomFaction, onlineFaction } = state
  if (!onlineFactions || onlineFactions.length <= 1) {
    return undefined
  }

  const language = getLanguage()
  const label = readMessage('onlineRoom.castle', language)
  const randomLabel = readMessage('onlineRoom.randomFaction', language)
  const random = { identifier: -1, label: randomLabel }
  const offered = onlineFactions.map(({ id: identifier, name }) => {
    const title = name ?? ''

    return { identifier, label: title }
  })
  const factions = onlineRandomFaction ? [random, ...offered] : offered

  return { label, factions, selected: onlineFaction }
}

function scenarioActions(
  state: OnlineLobbyState,
): readonly OnlineRoomActionView[] {
  if (!state.onlineHost || state.onlineLoading) {
    return []
  }

  const language = getLanguage()
  const selectLabel = readMessage('onlineRoom.chooseScenario', language)
  const timerLabel = readMessage('onlineRoom.turnTimer', language)
  const offLabel = readMessage('onlineRoom.timerOff', language)
  const minutes = state.onlineTurnMinutes
  const timer = minutes ? `${minutes} min` : offLabel
  const timerText = `${timerLabel} · ${timer}`

  return [
    {
      label: selectLabel,
      action: 'scenario',
      disabled: !state.onlineRoomLimit,
    },
    { label: timerText, action: 'timer', disabled: !state.selectedMap },
  ]
}

function saveAction(state: OnlineLobbyState): OnlineRoomActionView | undefined {
  const isHostLoading = state.onlineHost && state.onlineLoading
  if (!isHostLoading || !state.onlineSaveAvailable) {
    return undefined
  }

  const label = readMessage('onlineRoom.lastSave', getLanguage())

  return { label, action: 'save' }
}

function configurationView(state: OnlineLobbyState): MatchConfiguration {
  const language = getLanguage()
  const heading = readMessage('onlineRoom.scenario', language)
  const scenario = state.selectedMap
    ? scenarioTitle(state.selectedMap)
    : readMessage('onlineRoom.noScenario', language)
  const selectedMap = Boolean(state.selectedMap)
  const factionChoice = factionView(state)
  const controls = scenarioActions(state)
  const label = readMessage('onlineRoom.allowCheats', language)
  const checked = Boolean(state.onlineCheatsAllowed)
  const disabled = !state.onlineHost || Boolean(state.onlineLoading)
  const cheats = { label, checked, disabled }
  const save = saveAction(state)

  return {
    heading,
    scenario,
    selectedMap,
    factionChoice,
    controls,
    cheats,
    save,
  }
}

function footerView(
  state: OnlineLobbyState,
  sending: string,
  pendingScenario: number | undefined,
): OnlineMatchFooterProps {
  const language = getLanguage()
  if (!state.onlineHost) {
    const label = readMessage('onlineRoom.waitingForHost', language)

    return { kind: 'waiting', label }
  }

  const ready = state.onlineLoading
    ? state.onlineCanResume
    : state.onlineScenarioFits !== false
  const canChoose = pendingScenario === undefined && Boolean(state.selectedMap)
  const canPlay = (state.onlinePlayerCount || 0) >= 2 && ready
  const canStart = canChoose && canPlay
  const idleKey = state.onlineLoading ? 'onlineRoom.resume' : 'onlineRoom.start'
  const labelKey = sending ? 'onlineRoom.starting' : idleKey
  const label = readMessage(labelKey, language)
  const disabled = !canStart || Boolean(sending)

  return { kind: 'start', label, disabled }
}

export function matchPresentation(
  state: OnlineLobbyState,
  sending: string,
  pendingScenario: number | undefined,
): MatchPresentation {
  const roster = rosterView(state)
  const configuration = configurationView(state)
  const footer = footerView(state, sending, pendingScenario)

  return { roster, configuration, footer }
}

function factionOption(
  faction: MatchFaction,
  selected: number | undefined,
): HTMLOptionElement {
  const option = document.createElement('option')
  option.value = String(faction.identifier)
  option.textContent = faction.label
  option.defaultSelected = faction.identifier === selected

  return option
}

function factionField(choice: MatchFactionChoice): HTMLLabelElement {
  const label = document.createElement('label')
  const select = document.createElement('select')
  select.setAttribute('data-online-faction', '')
  const options = choice.factions.map((faction) =>
    factionOption(faction, choice.selected),
  )
  select.append(...options)
  label.append(choice.label, select)

  return label
}

function cheatsField(choice: MatchCheatsChoice): HTMLLabelElement {
  const label = document.createElement('label')
  label.className = 'online-cheats-option'
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('data-online-cheats', '')
  input.defaultChecked = choice.checked
  input.disabled = choice.disabled
  label.append(input, choice.label)

  return label
}

function actionButton(action: OnlineRoomActionView): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset['roomAction'] = action.action
  button.textContent = action.label
  button.disabled = Boolean(action.disabled)

  return button
}

export function renderMatchConfiguration(
  host: Element,
  view: MatchConfiguration,
): void {
  const heading = document.createElement('h3')
  heading.textContent = view.heading
  const scenario = document.createElement('p')
  scenario.textContent = view.scenario
  if (view.selectedMap) {
    scenario.setAttribute('translate', 'no')
  }

  const nodes: HTMLElement[] = [heading, scenario]
  if (view.factionChoice) {
    nodes.push(factionField(view.factionChoice))
  }

  if (view.controls.length) {
    const pair = document.createElement('div')
    pair.className = 'online-pair'
    pair.append(...view.controls.map(actionButton))
    nodes.push(pair)
  }

  nodes.push(cheatsField(view.cheats))
  if (view.save) {
    nodes.push(actionButton(view.save))
  }

  renderMaterialNodes(host, nodes)
}
