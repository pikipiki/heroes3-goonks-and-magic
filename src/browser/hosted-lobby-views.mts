import { refreshAlerts } from './hosted-alerts.mjs'
import { createDeleteDialog } from './hosted-delete-dialog.mjs'
import { createJoinField } from './hosted-join-field.mjs'
import { createHostedJoinSchema } from './hosted-join-schema.mjs'
import { joinMatch } from './hosted-join.mjs'
import { changeCode } from './hosted-lobby-actions.mjs'
import { renderLobby } from './hosted-lobby-render.mjs'
import type { HostedLobby, LobbySession, LobbyView } from './hosted-lobby.mjs'
import { createLibrary, createModes } from './hosted-mode-buttons.mjs'
import { updateOccupancy } from './hosted-presence.mjs'
import { createSeatRequests } from './hosted-requests.mjs'
import { createSavedActions } from './hosted-saved-actions.mjs'
import { removeScenarioControls } from './hosted-scenario-controls.mjs'
import {
  createSeatStore,
  type HostedEndpoints,
  type SavedSeat,
} from './hosted-seats.mjs'
import {
  detachUIPanel,
  useScreenComponents,
} from './ui/material-components.mjs'
import type { HostedJoinCodeOptions } from './hosted-join-code.types.mjs'
import type {
  CodeKind,
  HostedJoinFormServices,
} from './hosted-join-form.types.mjs'
import type { HostedJoinFormValues } from './hosted-join-schema.types.mjs'

function createSession(saved: SavedSeat | undefined): LobbySession {
  return {
    view: null,
    saved,
    created: undefined,
    pending: false,
    disposed: false,
    polling: false,
    codeKind: 'invite',
    alerts: {},
    background: new AbortController(),
  }
}

function showPanel(lobby: HostedLobby, view: LobbyView | null) {
  const { modes, intro, join, library, actions, layout } = lobby
  const panels = {
    create: modes.creation?.panel,
    join: join.field,
    'saved-list': library.library,
    saved: actions.panel,
  }
  for (const panel of [modes.modes, intro, ...Object.values(panels)])
    if (panel) detachUIPanel(panel, layout)

  const shown = view ? [panels[view]] : [modes.modes, intro]
  join.status.before(...shown.filter((panel) => panel !== undefined))
}

function createJoinServices(
  lobby: HostedLobby,
): Omit<HostedJoinFormServices, 'state' | 'formRef'> {
  const { endpoints, french, session } = lobby
  const poolAvailable = Boolean(endpoints.poolEndpoint)

  function readOptions(): HostedJoinCodeOptions {
    const kind = session.codeKind

    return { kind, poolAvailable }
  }

  function connect({ code }: HostedJoinFormValues): Promise<void> {
    return joinMatch(lobby, { code })
  }

  function updateCode(value: string): void {
    changeCode(lobby, value)
  }

  function chooseKind(kind: CodeKind): void {
    session.codeKind = kind
    changeCode(lobby, '')
  }

  const language = french ? 'fr' : 'en'
  const schema = createHostedJoinSchema(readOptions)

  return { language, schema, connect, changeCode: updateCode, chooseKind }
}

function openView(lobby: HostedLobby, view: LobbyView | null) {
  const { session, modes, join, library } = lobby
  removeScenarioControls(lobby)
  session.view = view
  showPanel(lobby, view)
  join.status.textContent = ''
  lobby.container.scrollTop = 0
  modes.creation?.button.setAttribute(
    'aria-expanded',
    String(view === 'create'),
  )
  modes.joinMode.setAttribute('aria-expanded', String(view === 'join'))
  modes.libraryMode.setAttribute('aria-expanded', String(view === 'saved-list'))
  lobby.render()

  if (view === 'join' && !session.disposed) {
    function createServices(): Omit<
      HostedJoinFormServices,
      'state' | 'formRef'
    > {
      return createJoinServices(lobby)
    }

    join.mount(createServices)
  }

  if (view === 'saved-list') library.heading.focus({ preventScroll: true })

  if (view === 'saved') void refreshAlerts(lobby)

  void updateOccupancy(lobby)
}

export interface LobbyRequest {
  readonly container: Element
  readonly endpoints: HostedEndpoints
  readonly french: boolean
  readonly requested: string | null
  readonly onJoining: () => void
}

export function createLobby(options: LobbyRequest): HostedLobby {
  const { container, endpoints, french, requested, onJoining } = options

  const translate = (english: string, frenchText: string) =>
    french ? frenchText : english

  const layout = document.createElement('div')
  layout.className = 'hosted-match-settings'
  const modes = createModes(translate, Boolean(endpoints.poolEndpoint))
  const library = createLibrary(translate, modes.libraryTitle)
  const join = createJoinField()
  const actions = createSavedActions(join.alerts, french, translate)
  const deletion = createDeleteDialog(translate)
  const intro = document.createElement('p')
  intro.textContent =
    'Le serveur garde la partie disponible quand l’hôte ferme le jeu.'
  layout.append(modes.modes, intro, join.status, deletion.dialog)
  container.append(layout)
  useScreenComponents(deletion.dialog)
  const seats = createSeatStore(endpoints)
  const saved =
    seats.list().find(({ matchId }) => matchId === requested) ?? seats.list()[0]
  const lobby: HostedLobby = {
    session: createSession(saved),
    endpoints,
    seats,
    summaries: new Map(),
    claims: new Map(),
    request: createSeatRequests(endpoints),
    translate,
    french,
    container,
    layout,
    intro,
    modes,
    library,
    actions,
    join,
    deletion,
    render: () => renderLobby(lobby),
    showMode: (view) => openView(lobby, view),
    onJoining,
  }

  return lobby
}
