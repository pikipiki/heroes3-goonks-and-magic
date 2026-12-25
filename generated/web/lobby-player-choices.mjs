import { lobbyOrders } from './engine/game-orders.mjs'
export const FULL_INCOME = 100
function valueOf(player, setting) {
  return player[setting] ?? FULL_INCOME
}
function isWaiting(players, { color, setting, previous }) {
  const player = players.find((entry) => entry.color === color)
  return player !== undefined && valueOf(player, setting) === previous
}
function isSameSetting(first, second) {
  return first.color === second.color && first.setting === second.setting
}
function withPending(player, pending) {
  const choices = pending.filter(({ color }) => color === player.color)
  return choices.reduce(
    (shown, { setting, value }) => ({ ...shown, [setting]: value }),
    player,
  )
}
export function createPlayerChoices(send) {
  let players = []
  let selectedMap
  let pending = []
  function settle(lobby) {
    const sameMap = lobby.selectedMap === selectedMap
    const nextPlayers = lobby.players ?? []
    players = nextPlayers
    selectedMap = lobby.selectedMap
    pending = sameMap
      ? pending.filter((choice) => isWaiting(nextPlayers, choice))
      : []
  }
  function begin(color, setting, value) {
    const player = players.find((entry) => entry.color === color)
    if (!player) {
      return
    }
    const previous = valueOf(player, setting)
    const chosen = { color, setting, previous, value }
    const others = pending.filter((choice) => !isSameSetting(choice, chosen))
    pending = [...others, chosen]
  }
  function show(lobby) {
    if (pending.length === 0) {
      return lobby
    }
    const shownPlayers = players.map((player) => withPending(player, pending))
    return { ...lobby, players: shownPlayers }
  }
  function chooseTown(color, town) {
    begin(color, 'faction', town)
    lobbyOrders.setPlayerTown(send, color, town)
  }
  function chooseIncome(color, income) {
    begin(color, 'incomePercent', income)
    lobbyOrders.setPlayerIncome(send, color, income)
  }
  return { show, settle, chooseTown, chooseIncome }
}
