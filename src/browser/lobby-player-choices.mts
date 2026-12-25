import { lobbyOrders } from './engine/game-orders.mjs'
import type { LobbyPlayer, LobbyState } from './engine/lobby-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

type PlayerSetting = 'faction' | 'incomePercent'

interface PendingChoice {
  readonly color: number
  readonly setting: PlayerSetting
  readonly previous: number
  readonly value: number
}

export interface PlayerChoices {
  readonly show: (lobby: LobbyState) => LobbyState
  readonly settle: (lobby: LobbyState) => void
  readonly chooseTown: (color: number, town: number) => void
  readonly chooseIncome: (color: number, income: number) => void
}

export const FULL_INCOME = 100

function valueOf(player: LobbyPlayer, setting: PlayerSetting): number {
  return player[setting] ?? FULL_INCOME
}

export function createPlayerChoices(send: SendOrder): PlayerChoices {
  let players: readonly LobbyPlayer[] = []
  let selectedMap: string | undefined
  let pending: readonly PendingChoice[] = []

  function isWaiting({ color, setting, previous }: PendingChoice): boolean {
    const player = players.find((entry) => entry.color === color)

    return player !== undefined && valueOf(player, setting) === previous
  }

  function settle(lobby: LobbyState): void {
    const sameMap = lobby.selectedMap === selectedMap
    players = lobby.players ?? []
    selectedMap = lobby.selectedMap
    pending = sameMap ? pending.filter(isWaiting) : []
  }

  function begin(color: number, setting: PlayerSetting, value: number): void {
    const player = players.find((entry) => entry.color === color)

    if (!player) {
      return
    }

    const others = pending.filter(
      (choice) => choice.color !== color || choice.setting !== setting,
    )
    const previous = valueOf(player, setting)
    pending = [...others, { color, setting, previous, value }]
  }

  function withPending(player: LobbyPlayer): LobbyPlayer {
    return pending
      .filter(({ color }) => color === player.color)
      .reduce(
        (shown, { setting, value }) => ({ ...shown, [setting]: value }),
        player,
      )
  }

  function show(lobby: LobbyState): LobbyState {
    return pending.length === 0
      ? lobby
      : { ...lobby, players: players.map(withPending) }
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
