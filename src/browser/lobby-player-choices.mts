import { lobbyOrders } from './engine/game-orders.mjs'
import type { LobbyPlayer, LobbyState } from './engine/lobby-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type {
  PendingChoice,
  PlayerChoices,
  PlayerSetting,
} from './lobby-player-choices.types.mjs'

export const FULL_INCOME = 100

function valueOf(player: LobbyPlayer, setting: PlayerSetting): number {
  return player[setting] ?? FULL_INCOME
}

function isWaiting(
  players: readonly LobbyPlayer[],
  { color, setting, previous }: PendingChoice,
): boolean {
  const player = players.find((entry) => entry.color === color)

  return player !== undefined && valueOf(player, setting) === previous
}

function isSameSetting(first: PendingChoice, second: PendingChoice): boolean {
  return first.color === second.color && first.setting === second.setting
}

function withPending(
  player: LobbyPlayer,
  pending: readonly PendingChoice[],
): LobbyPlayer {
  const choices = pending.filter(({ color }) => color === player.color)

  return choices.reduce(
    (shown, { setting, value }) => ({ ...shown, [setting]: value }),
    player,
  )
}

export function createPlayerChoices(send: SendOrder): PlayerChoices {
  let players: readonly LobbyPlayer[] = []
  let selectedMap: string | undefined
  let pending: readonly PendingChoice[] = []

  function settle(lobby: LobbyState): void {
    const sameMap = lobby.selectedMap === selectedMap
    const nextPlayers = lobby.players ?? []

    players = nextPlayers
    selectedMap = lobby.selectedMap
    pending = sameMap
      ? pending.filter((choice) => isWaiting(nextPlayers, choice))
      : []
  }

  function begin(color: number, setting: PlayerSetting, value: number): void {
    const player = players.find((entry) => entry.color === color)

    if (!player) {
      return
    }

    const previous = valueOf(player, setting)
    const chosen: PendingChoice = { color, setting, previous, value }
    const others = pending.filter((choice) => !isSameSetting(choice, chosen))

    pending = [...others, chosen]
  }

  function show(lobby: LobbyState): LobbyState {
    if (pending.length === 0) {
      return lobby
    }

    const shownPlayers = players.map((player) => withPending(player, pending))

    return { ...lobby, players: shownPlayers }
  }

  function chooseTown(color: number, town: number): void {
    begin(color, 'faction', town)
    lobbyOrders.setPlayerTown(send, color, town)
  }

  function chooseIncome(color: number, income: number): void {
    begin(color, 'incomePercent', income)
    lobbyOrders.setPlayerIncome(send, color, income)
  }

  return { show, settle, chooseTown, chooseIncome }
}
