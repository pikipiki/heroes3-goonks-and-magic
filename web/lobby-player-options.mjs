import { lobbyOrders } from './engine/game-orders.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
const usualIncomes = [100, 85, 70]
const renderedKeys = new WeakMap()
const incomeChoices = new WeakMap()
const withoutMarkup = (value) => String(value ?? '').replace(/[&<>"']/g, '')
const elementIn = (parent, selector) =>
  required(parent.querySelector(selector), `lobby players ${selector}`)
function mountPlayerPanel(menu) {
  const panel = document.createElement('section')
  panel.className = 'lobby-panel lobby-players'
  const area = menu.querySelector('.lobby-extra-options') || menu
  area.prepend(panel)
  renderMarkup(
    panel,
    '<h2><span>Players and castles on the selected map</span><strong data-scenario-player-count></strong></h2><div class="lobby-panel-body"><p class="lobby-help">Choose the starting castle for each player on the selected map.</p><div class=custom-player-towns></div></div>',
  )
  return panel
}
function castleMarkup({ color, name, faction, factions }) {
  const options = (factions || []).map(
    (choice) =>
      `<option value="${choice.id}" ${choice.id === faction ? 'selected' : ''}>${withoutMarkup(choice.name)}</option>`,
  )
  return `<label><span class="lobby-player-label"><i class="lobby-player-colour" data-player-colour="${Number(color)}" aria-hidden="true"></i>${withoutMarkup(name)}</span><select data-player-castle="${color}"><option value=-1>Random castle</option>${options.join('')}</select></label>`
}
function incomeMarkup({ color, name, incomePercent }) {
  const income = incomePercent ?? 100
  const label = `${getLanguage() === 'fr' ? 'Revenus de' : 'Income for'} ${withoutMarkup(name)}`
  const options = [...new Set([...usualIncomes, income])].map(
    (value) =>
      `<option value="${value}" ${value === income ? 'selected' : ''}>${value} %</option>`,
  )
  return `<label>${label}<select data-player-income="${Number(color)}" aria-label="${label}">${options.join('')}</select></label>`
}
function bindPlayers(towns, command) {
  for (const select of towns.querySelectorAll('[data-player-castle]'))
    select.onchange = () => {
      if (select.isConnected)
        lobbyOrders.setPlayerTown(
          command,
          Number(select.dataset.playerCastle),
          Number(select.value),
        )
    }
  for (const select of towns.querySelectorAll('[data-player-income]')) {
    const choice = { native: '', pending: null }
    incomeChoices.set(select, choice)
    select.onchange = () => {
      if (!select.isConnected) return
      choice.pending = { previous: choice.native, value: select.value }
      lobbyOrders.setPlayerIncome(
        command,
        Number(select.dataset.playerIncome),
        Number(select.value),
      )
    }
  }
}
function showIncome(select, incomePercent) {
  const choice = required(incomeChoices.get(select), 'player income')
  const native = String(incomePercent)
  if (choice.pending?.previous !== native) choice.pending = null
  choice.native = native
  const value = choice.pending?.value ?? native
  if (![...select.options].some((option) => option.value === value)) {
    const option = document.createElement('option')
    option.value = value
    option.textContent = `${value} %`
    select.append(option)
  }
  select.value = value
}
function showPlayer(towns, { color, faction, incomePercent }) {
  const find = (name) => towns.querySelector(`[${name}="${Number(color)}"]`)
  const castle = find('data-player-castle')
  const income = find('data-player-income')
  if (castle) castle.value = String(faction)
  if (income) showIncome(income, incomePercent ?? 100)
}
export function updatePlayerOptions(menu, players, command, disabled) {
  const mounted = menu.querySelector('.lobby-players')
  if (!players?.length) {
    if (mounted) {
      renderMarkup(mounted, '')
      mounted.remove()
    }
    return
  }
  const panel = mounted ?? mountPlayerPanel(menu)
  const towns = elementIn(panel, '.custom-player-towns')
  const count = elementIn(panel, '[data-scenario-player-count]')
  const key = JSON.stringify([
    players.map(({ color, name, factions }) => ({ color, name, factions })),
    getLanguage(),
  ])
  if (count.textContent !== String(players.length))
    count.textContent = String(players.length)
  if (renderedKeys.get(towns) !== key) {
    renderedKeys.set(towns, key)
    renderMarkup(
      towns,
      players
        .map((player) => castleMarkup(player) + incomeMarkup(player))
        .join(''),
    )
    bindPlayers(towns, command)
  }
  for (const player of players) showPlayer(towns, player)
  for (const select of towns.querySelectorAll('select'))
    select.disabled = disabled
}
