import { getLanguage } from './locale-state.mjs'
import type { RoomEntryState, RoomTranslate } from './online-room-entry.mjs'
import type { ScenarioMap } from './scenario-matching.types.mjs'

interface OnlineFaction {
  readonly id: number
  readonly name?: string
}

export interface OnlineScenario extends ScenarioMap {
  readonly index: number
  readonly name: string
  readonly path?: string
  readonly humanSeats?: number
  readonly castleChoice?: boolean | number
  readonly humanCastleChoices?: number
}

export interface OnlineLobbyState extends RoomEntryState {
  readonly mode?: string
  readonly onlinePage?: string
  readonly onlineCanCreate?: boolean
  readonly onlineInvitation?: string
  readonly onlineMatch?: boolean
  readonly onlineAccount?: string
  readonly onlineHost?: boolean
  readonly onlineLoading?: boolean
  readonly onlineSaveAvailable?: boolean
  readonly onlineCanResume?: boolean
  readonly onlinePlayerCount?: number
  readonly onlineRoomLimit?: number
  readonly onlineTurnMinutes?: number
  readonly onlineFactions?: readonly OnlineFaction[]
  readonly onlineFaction?: number
  readonly onlineRandomFaction?: boolean
  readonly onlineCheatsAllowed?: boolean
  readonly onlineScenarios?: readonly OnlineScenario[]
  readonly onlineScenarioIndex?: number
  readonly onlineScenarioFits?: boolean
  readonly mapsLoading?: boolean
  readonly selectedMap?: string
}

export interface OnlineSession {
  state: OnlineLobbyState
  page: string
  classicMode: boolean
  sending: string
  answerDeadline: number
  limit: number
  privateRoom: boolean
  loadGame: boolean
  roomView: string
  pendingScenario: number | undefined
  defaultScenario: boolean
  readonly requested: Map<string | undefined, number>
}

export const answerLimit = 6000

export const createSession = (): OnlineSession => ({
  state: {},
  page: '',
  classicMode: false,
  sending: '',
  answerDeadline: Infinity,
  limit: 2,
  privateRoom: true,
  loadGame: false,
  roomView: '',
  pendingScenario: undefined,
  defaultScenario: false,
  requested: new Map(),
})

export const translate: RoomTranslate = (english, french) =>
  getLanguage() === 'fr' ? french : english

export const viewOf = ({ page, roomView }: OnlineSession) =>
  page === 'match' && roomView ? roomView : page

export function changePage(session: OnlineSession, page: string) {
  session.answerDeadline = Infinity
  session.sending = ''
  session.roomView = ''
  session.pendingScenario = undefined
  session.defaultScenario = false
  session.requested.clear()
  if (!page) session.classicMode = false

  if (page === 'create') {
    session.limit = 2
    session.privateRoom = true
    session.loadGame = false
  }

  session.page = page
}

export function forgetAnswer(session: OnlineSession) {
  session.answerDeadline = Infinity
  session.sending = ''
  session.pendingScenario = undefined
}
