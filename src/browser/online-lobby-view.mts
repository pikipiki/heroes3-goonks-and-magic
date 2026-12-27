import {
  createLobbyPanel,
  elementIn,
  type LobbyPanel,
} from './online-lobby-panel.mjs'
import { translate, viewOf, type OnlineSession } from './online-lobby-state.mjs'
import {
  onlineInviteCandidates,
  onlineRoomEntry,
  onlineRoomTitle,
} from './online-room-entry.mjs'
import {
  matchPresentation,
  renderMatchConfiguration,
} from './online-room-markup.mjs'
import { createScenarioList } from './online-scenario-list.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  readMessage,
  showOnlineInviteCandidates,
  showOnlineInviteSearch,
  showOnlineMatchBody,
  showOnlineMatchFooter,
  showOnlineRoomAction,
  showOnlineRoomEntry,
} from './ui/mui-runtime.mjs'
import { useScreenComponents } from './ui/material-components.mjs'

import type { MatchBody } from './online-room-markup.types.mjs'
import type { OnlineRoomActionView } from '../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'

const entryViews = new Set(['browser', 'create', 'preview'])
const nestedViews = new Set(['invite', 'scenario'])

function backToRoom(disabled = false): OnlineRoomActionView {
  const language = getLanguage()
  const label = readMessage('onlineRoom.backToRoom', language)

  return { label, action: 'room', disabled }
}

function showMatch(host: Element, presentation: MatchBody): void {
  showOnlineMatchBody(host, presentation.roster)
  const configuration = required(
    host.querySelector('[data-online-match-configuration]'),
    'online match configuration',
  )
  renderMatchConfiguration(configuration, presentation.configuration)
}

interface ViewContext {
  readonly view: LobbyPanel
  readonly session: OnlineSession
  readonly scenarios: ReturnType<typeof createScenarioList>
}

function filterPlayers({ view, session }: ViewContext) {
  const { body } = view.parts
  const search = elementIn<HTMLInputElement>(
    body,
    '[data-online-player-search]',
  )
  const candidates = onlineInviteCandidates(
    session.state,
    search.value,
    session.requested,
  )
  const list = elementIn(body, '[data-online-players]')
  view.paint(list, { candidates }, showOnlineInviteCandidates)
  view.updateNotice(
    required(search.closest('section'), 'online invitation section'),
    'players',
    candidates.length
      ? ''
      : readMessage('onlineRoom.noMatchingPlayers', getLanguage()),
  )
}

function renderInvite(context: ViewContext): void {
  const { view } = context
  const { body, footer } = view.parts
  const language = getLanguage()
  if (!body.querySelector('[data-online-player-search]')) {
    const searchLabel = readMessage('onlineRoom.findPlayer', language)
    view.paint(body, searchLabel, showOnlineInviteSearch)
  }

  filterPlayers(context)
  view.paint(footer, backToRoom(), showOnlineRoomAction)
}

function renderBody(context: ViewContext, name: string) {
  const { view, session, scenarios } = context
  const { body, footer } = view.parts
  const { state, sending, pendingScenario } = session
  if (entryViews.has(name)) {
    const entry = onlineRoomEntry(name, session)
    view.paint(body, entry.body, showOnlineRoomEntry)
    view.paint(footer, entry.footer, showOnlineRoomAction)
  } else if (name === 'invite') {
    renderInvite(context)
  } else if (name === 'scenario') {
    scenarios.render(body)
    view.paint(footer, backToRoom(Boolean(sending)), showOnlineRoomAction)
  } else {
    const match = matchPresentation(state, sending, pendingScenario)
    const presentation = {
      roster: match.roster,
      configuration: match.configuration,
    }
    view.paint(body, presentation, showMatch)
    view.paint(footer, match.footer, showOnlineMatchFooter)
  }
}

function renderHeader({ view, session }: ViewContext, name: string) {
  const { parts, actions, panel } = view
  const { state, sending } = session
  const nested = nestedViews.has(name)
  const busy = Boolean(state.onlineCreating || sending)
  if (nested) actions.removeClose()
  else actions.showClose(parts, name === 'create' && busy)

  panel.dataset.onlineView = name
  parts.title.textContent = onlineRoomTitle(name, translate) ?? null
  parts.account.textContent = state.onlineAccount || ''
  if (nested || busy) actions.removeClassic()
  else actions.showClassic()
}

export function createLobbyView(root: Element, session: OnlineSession) {
  const view = createLobbyPanel(root)
  const scenarios = createScenarioList(session, view)
  const context = { view, session, scenarios }
  let scrollTop = 0

  function unmount() {
    ;({ scrollTop } = view.parts.body)
    view.unmount()
    scenarios.forget()
  }

  function render() {
    const active = Boolean(session.page) && !session.classicMode
    root.toggleAttribute('data-mobile-online', active)
    const { mounted } = view
    if (!active) {
      if (mounted) unmount()

      return
    }

    if (!mounted) view.mount()

    const name = viewOf(session)
    renderHeader(context, name)
    renderBody(context, name)
    if (mounted) return

    view.parts.body.scrollTop = scrollTop
    useScreenComponents(view.panel)
  }

  return {
    panel: view.panel,
    filterPlayers: () => filterPlayers(context),
    render,
    get mounted() {
      return view.mounted
    },
    scrollToTop() {
      view.parts.body.scrollTop = 0
    },
    resetScroll() {
      if (view.body) view.body.scrollTop = 0

      scrollTop = 0
    },
  }
}

export type LobbyView = ReturnType<typeof createLobbyView>
