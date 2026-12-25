import { canManageRooms, sendOnlineRoomAction } from './engine/engine-texts.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import {
  lobbyOrders,
  onlineOrders,
  windowOrders,
} from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  answerLimit,
  changePage,
  createSession,
  forgetAnswer,
  translate,
  type OnlineLobbyState,
  type OnlineSession,
} from './online-lobby-state.mjs'
import { createLobbyView, type LobbyView } from './online-lobby-view.mjs'
import { onlineUnconfirmedMessage } from './online-room-entry.mjs'
import { isVisibleScenario } from './scenario-title.mjs'

type LobbyCommand = (action: number, ...values: number[]) => void

interface LobbyContext {
  readonly session: OnlineSession
  readonly view: LobbyView
  readonly command: LobbyCommand
  readonly refresh: () => void
}

type RoomAction = (context: LobbyContext, roomId: string | undefined) => void

const turnLimits = [0, 1, 2, 3, 5, 10]

function begin(
  { session, view, command }: LobbyContext,
  action: string,
  code: number,
  ...values: number[]
) {
  session.sending = action
  session.answerDeadline = Date.now() + answerLimit
  view.render()
  command(code, ...values)
}

function openScenarios({ session, view }: LobbyContext) {
  const { onlineHost, onlineLoading, onlineRoomLimit } = session.state
  if (session.page !== 'match' || !onlineHost) return

  if (onlineLoading || !onlineRoomLimit) return

  session.classicMode = false
  session.roomView = 'scenario'
  view.render()
  view.scrollToTop()
}

function openRoomView({ session, view }: LobbyContext, roomView: string) {
  session.roomView = roomView
  view.render()
  view.scrollToTop()
}

function chooseScenario(context: LobbyContext, roomId: string | undefined) {
  const { session, view } = context
  const index = Number(roomId)
  session.defaultScenario = true
  if (index === session.state.onlineScenarioIndex) {
    session.roomView = ''
    view.render()

    return
  }

  session.pendingScenario = index
  begin(context, 'choose-scenario', orderCodes.chooseOnlineMap, index)
}

const setPrivate =
  (privateRoom: boolean): RoomAction =>
  ({ session, view }) => {
    session.privateRoom = privateRoom
    view.render()
  }

const setLoading =
  (loadGame: boolean): RoomAction =>
  ({ session, view }) => {
    session.loadGame = loadGame
    view.render()
  }

const roomActions = new Map<string | undefined, RoomAction>([
  [
    'classic',
    ({ session, view, refresh }) => {
      session.classicMode = true
      view.render()
      refresh()
    },
  ],
  ['back', ({ command }) => windowOrders.cancel(command)],
  ['create', ({ command }) => onlineOrders.createRoom(command)],
  [
    'limit',
    ({ session, view }, roomId) => {
      session.limit = Number(roomId)
      view.render()
    },
  ],
  ['private', setPrivate(true)],
  ['public', setPrivate(false)],
  ['new', setLoading(false)],
  ['load', setLoading(true)],
  [
    'confirm-room',
    (context) => {
      const { limit, privateRoom, loadGame } = context.session
      begin(
        context,
        'confirm-room',
        orderCodes.confirmOnlineRoom,
        limit,
        Number(privateRoom),
        Number(loadGame),
      )
    },
  ],
  ['preview', (_context, roomId) => sendOnlineRoomAction(0, roomId)],
  ['join', (context) => begin(context, 'join', orderCodes.joinOnlineRoom)],
  ['invite', (context) => openRoomView(context, 'invite')],
  ['room', (context) => openRoomView(context, '')],
  [
    'send-invite',
    ({ session, view }, roomId) => {
      session.requested.set(roomId, Date.now() + answerLimit)
      sendOnlineRoomAction(1, roomId)
      view.render()
    },
  ],
  ['scenario', openScenarios],
  ['choose-scenario', chooseScenario],
  [
    'timer',
    ({ session, command }) => {
      const current = turnLimits.indexOf(session.state.onlineTurnMinutes || 0)
      onlineOrders.setTurnLimit(command, turnLimits[current + 1] ?? 0)
    },
  ],
  ['save', ({ command }) => onlineOrders.chooseSave(command)],
  ['start', (context) => begin(context, 'start', orderCodes.startGame)],
])

function changeOption({ session, command }: LobbyContext, target: unknown) {
  const { onlineHost, onlineLoading } = session.state
  if (
    target instanceof HTMLSelectElement &&
    target.matches('[data-online-faction]')
  )
    lobbyOrders.chooseTown(command, Number(target.value))

  if (
    target instanceof HTMLInputElement &&
    target.matches('[data-online-cheats]') &&
    onlineHost &&
    !onlineLoading
  )
    onlineOrders.allowCheats(command, target.checked)
}

function listen(context: LobbyContext) {
  const { view } = context
  view.panel.addEventListener('click', (event) => {
    const target = closestTarget<HTMLButtonElement>(event, '[data-room-action]')
    if (!view.mounted || !target || target.disabled) return

    const { roomAction, roomId } = target.dataset
    roomActions.get(roomAction)?.(context, roomId)
  })
  view.panel.addEventListener('input', ({ target }) => {
    if (
      target instanceof Element &&
      target.matches('[data-online-player-search]')
    )
      view.filterPlayers()
  })
  view.panel.addEventListener('change', ({ target }) =>
    changeOption(context, target),
  )
}

function chooseDefaultScenario({ session, command }: LobbyContext) {
  const { state } = session
  if (session.page !== 'match' || session.defaultScenario) return

  if (!state.onlineHost || state.onlineLoading || !state.onlineRoomLimit) return

  const visible = (state.onlineScenarios || []).filter(isVisibleScenario)
  const preferred = visible.find((map) => map.width === 36 && map.castleChoice)
  if (!preferred && state.mapsLoading) return

  session.defaultScenario = true
  const unusable =
    !state.onlineScenarioFits ||
    !isVisibleScenario({ name: state.selectedMap ?? '' })
  const chosen = preferred ?? (unusable ? visible[0] : undefined)
  if (!chosen || chosen.index === state.onlineScenarioIndex) return

  session.pendingScenario = chosen.index
  session.answerDeadline = Date.now() + answerLimit
  command(orderCodes.chooseOnlineMap, chosen.index)
}

const pageOf = ({ mode, onlinePage }: OnlineLobbyState) =>
  mode === 'online-lobby' && canManageRooms() ? onlinePage || '' : ''

export function createOnlineLobby(
  root: Element,
  command: LobbyCommand,
  refresh: () => void,
  notify: (message: string) => void,
) {
  const session = createSession()
  const view = createLobbyView(root, session)
  const context = { session, view, command, refresh }
  listen(context)

  return {
    get active() {
      return view.mounted
    },
    get classic() {
      return session.classicMode && Boolean(session.page)
    },
    show() {
      session.classicMode = false
      view.render()
    },
    openScenarios: () => openScenarios(context),
    update(next: OnlineLobbyState) {
      session.state = next
      const page = pageOf(next)
      if (page !== session.page) {
        changePage(session, page)
        view.resetScroll()
      }

      const { pendingScenario } = session
      if (
        pendingScenario !== undefined &&
        pendingScenario === next.onlineScenarioIndex
      ) {
        forgetAnswer(session)
        session.roomView = ''
      }

      if (Date.now() >= session.answerDeadline) {
        notify(
          onlineUnconfirmedMessage(
            session.pendingScenario !== undefined,
            translate,
          ),
        )
        forgetAnswer(session)
      }

      chooseDefaultScenario(context)
      view.render()
    },
  }
}
