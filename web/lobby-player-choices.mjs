import { lobbyOrders } from './engine/game-orders.mjs'
export const FULL_INCOME = 100
function valueOf(player, setting) {
  return player[setting] ?? FULL_INCOME
}
export function createPlayerChoices(send) {
  let players = []
  let selectedMap
  let pending = []
  function isWaiting({ color, setting, previous }) {
    const player = players.find((entry) => entry.color === color)
    return player !== undefined && valueOf(player, setting) === previous
  }
  function settle(lobby) {
    const sameMap = lobby.selectedMap === selectedMap
    players = lobby.players ?? []
    selectedMap = lobby.selectedMap
    pending = sameMap ? pending.filter(isWaiting) : []
  }
  function begin(color, setting, value) {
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
  function withPending(player) {
    return pending
      .filter(({ color }) => color === player.color)
      .reduce(
        (shown, { setting, value }) => ({ ...shown, [setting]: value }),
        player,
      )
  }
  function show(lobby) {
    return pending.length === 0
      ? lobby
      : { ...lobby, players: players.map(withPending) }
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
