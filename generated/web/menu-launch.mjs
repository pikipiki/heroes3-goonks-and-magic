import { orderCodes } from './engine/order-codes.mjs'
const destinations = new Map([
  [orderCodes.openNewGame, 'lobby'],
  [orderCodes.openSavedGames, 'load'],
  [orderCodes.openCampaigns, 'campaign'],
])
const isLaunchAction = (action) => destinations.has(action)
export function createMenuLaunch({
  onChange = () => {},
  clock = () => Date.now(),
  timeout = 25000,
} = {}) {
  let pending = null
  const clear = () => {
    pending = null
    onChange(null)
  }
  return {
    begin(action, mode) {
      if (!isLaunchAction(action) || mode !== 'menu') return true
      if (pending) return false
      pending = { action, at: clock(), failed: false }
      onChange(pending)
      return true
    },
    observe(state) {
      if (!pending && state.mode === 'connecting') {
        pending = {
          action: isLaunchAction(state.launchAction)
            ? state.launchAction
            : orderCodes.openNewGame,
          at: clock(),
          failed: false,
        }
        onChange(pending)
      }
      if (!pending) return
      if (
        (state.mode === destinations.get(pending.action) && state.lobbyReady) ||
        (pending.action === orderCodes.openCampaigns &&
          ['campaign-scenario', 'campaign-intro', 'campaign-loading'].includes(
            state.mode,
          )) ||
        ['map', 'town', 'battle', 'dialog'].includes(state.mode)
      )
        clear()
    },
    tick() {
      if (pending && !pending.failed && clock() - pending.at >= timeout) {
        pending = { ...pending, failed: true }
        onChange(pending)
      }
    },
    clear,
    get pending() {
      return pending
    },
  }
}
export function restartLaunchURL(href, action) {
  const url = new URL(href)
  for (const key of ['new-game', 'choose-save', 'new-campaign', 'custom-game'])
    url.searchParams.delete(key)
  const newGame =
    action === orderCodes.openCampaigns ? 'new-campaign' : 'new-game'
  url.searchParams.set(
    action === orderCodes.openSavedGames ? 'choose-save' : newGame,
    '1',
  )
  return url.href
}
