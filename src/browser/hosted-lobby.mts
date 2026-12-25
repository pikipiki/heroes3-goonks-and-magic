import {
  hostedInvitationCode,
  hostedJoinCodeHintKey,
} from './hosted-join-code.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'
import type { createLibrary, createModes } from './hosted-mode-buttons.mjs'
import type { DeleteDialog } from './hosted-delete-dialog.mjs'
import type { CodeKind, JoinField } from './hosted-join-form.types.mjs'
import type { RequestSeat } from './hosted-requests.mjs'
import type { SavedActions } from './hosted-saved-actions.mjs'
import {
  normalizeSeatCode,
  type HostedEndpoints,
  type SavedSeat,
  type SeatStore,
} from './hosted-seats.mjs'
import type { TimedWait } from './timed-wait.mjs'

export type LobbyView = 'create' | 'join' | 'saved' | 'saved-list'

export interface AlertSeat {
  readonly token?: string
  readonly endpoint?: string | undefined
  readonly matchId?: string | undefined
}

export interface AlertsState extends AlertSeat {
  checking?: boolean
  enabled?: boolean
  target?: string
}

export interface PresenceSummary {
  readonly matchId: string
  readonly players: number
  readonly connectedPlayers: number
  readonly computerPlayers?: number
  readonly canDelete?: boolean
  readonly isHost?: boolean
}

export interface ScenarioControls {
  readonly chooser: HTMLLabelElement
  readonly select: HTMLSelectElement
  readonly start: HTMLButtonElement
  remembered?: SavedSeat | undefined
}

export interface LobbySession {
  view: LobbyView | null
  saved: SavedSeat | undefined
  created: SavedSeat | undefined
  pending: boolean
  disposed: boolean
  polling: boolean
  codeKind: CodeKind
  alerts: AlertsState
  background: AbortController
  presenceWait?: TimedWait
  previousReport?: Promise<unknown>
  scenario?: ScenarioControls | undefined
  loading?: HTMLElement | undefined
  deleteTarget?: SavedSeat
}

export interface HostedLobby {
  readonly session: LobbySession
  readonly endpoints: HostedEndpoints
  readonly seats: SeatStore
  readonly summaries: Map<string, PresenceSummary>
  readonly claims: Map<string, string>
  readonly request: RequestSeat
  readonly translate: HostTranslate
  readonly french: boolean
  readonly container: Element
  readonly layout: Element
  readonly intro: Element
  readonly modes: ReturnType<typeof createModes>
  readonly library: ReturnType<typeof createLibrary>
  readonly actions: SavedActions
  readonly join: JoinField
  readonly deletion: DeleteDialog
  readonly render: () => void
  readonly showMode: (view: LobbyView | null) => void
  readonly onJoining: () => void
}

const statusViews: ReadonlySet<LobbyView | null> = new Set([
  'saved',
  'join',
  'saved-list',
])

export function seatCode({ join }: HostedLobby): string {
  return normalizeSeatCode(join.readCode())
}

export function inviteCode({ join, session, endpoints }: HostedLobby): string {
  return hostedInvitationCode(join.readCode(), {
    kind: session.codeKind,
    poolAvailable: Boolean(endpoints.poolEndpoint),
  })
}

export function alertSeat(lobby: HostedLobby): AlertSeat & { token: string } {
  if (lobby.join.readCode().trim()) return { token: seatCode(lobby) }

  const { saved } = lobby.session

  return {
    token: normalizeSeatCode(saved?.token ?? ''),
    endpoint: saved?.endpoint,
    matchId: saved?.matchId,
  }
}

export const sameAlertSeat = (state: AlertSeat, seat: AlertSeat) =>
  state.token === seat.token &&
  state.endpoint === seat.endpoint &&
  state.matchId === seat.matchId

export function showActionStatus(
  { join, session }: HostedLobby,
  message: string,
) {
  const { status } = join
  status.textContent = message
  if (status.isConnected && statusViews.has(session.view))
    status.scrollIntoView({ block: 'nearest' })
}

export function codeHint(
  { join, session, translate }: HostedLobby,
  value: string = join.readCode(),
): string {
  const message = hostedJoinCodeHintKey(value, session.codeKind)

  if (message === 'hostedJoin.matchNumber') {
    return translate(
      'This is the match number. Ask the host for the invitation code.',
      'Ceci est le numéro de la partie. Demande à l’hôte son code d’invitation.',
    )
  }

  return message === 'hostedJoin.invalidPersonalCode'
    ? translate(
        'Paste your personal code to resume your seat.',
        'Colle ton code personnel pour retrouver ta place.',
      )
    : translate(
        'Enter the four-letter invitation code.',
        'Saisis les quatre lettres du code d’invitation.',
      )
}

export function restartBackground({ session }: HostedLobby) {
  session.background.abort()
  session.background = new AbortController()
}
