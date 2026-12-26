import { armyOrders } from './engine/army-orders.mjs'
import {
  armyUpgradeAffordable,
  createUpgradePage,
} from './army-upgrade-page.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
export {
  armyUpgradeAffordable,
  armyUpgradeUnavailableMessage,
} from './army-upgrade-page.mjs'
const answerLimit = 5000
const untouched = {
  quote: null,
  message: '',
  pending: false,
  running: false,
  failed: false,
}
if (typeof Image !== 'undefined') {
  const icon = new Image()
  icon.src = new URL('./h3-theme/troops.svg', import.meta.url).href
  icon.decode?.().catch(() => {})
}
function stopWaiting(request, message) {
  request.pending = false
  request.message = message
}
function applyOperation(request, operation, army) {
  const answered =
    request.pending &&
    operation?.armyId === army &&
    operation.hash === request.quote?.hash
  if (!answered) return false
  if (operation.status === 'running') request.running = true
  if (operation.status === 'failed') {
    request.failed = true
    request.quote = null
    stopWaiting(request, readMessage('armyUpgrade.interrupted', getLanguage()))
  }
  const finished = operation.status === 'done' && request.running
  if (finished) request.pending = false
  return finished
}
function applyQuote(request, quote) {
  if (
    request.pending &&
    quote.status !== 'ready' &&
    quote.hash !== request.quote?.hash
  )
    stopWaiting(request, readMessage('armyUpgrade.changed', getLanguage()))
  if (!request.pending && !request.failed) request.quote = quote
  if (quote.status === 'unavailable' && request.pending)
    stopWaiting(
      request,
      readMessage('armyUpgrade.quoteUnavailable', getLanguage()),
    )
}
const refuseUpgrade = (request) =>
  stopWaiting(request, readMessage('armyUpgrade.refused', getLanguage()))
const missingQuote = () =>
  readMessage('armyUpgrade.missingQuote', getLanguage())
export function createArmyUpgrades({ root, command, portraitSource }) {
  const page = createUpgradePage(root, { confirm, close }, portraitSource)
  const quoteLimit = createTimer(answerLimit, reportMissingQuote)
  const upgradeLimit = createTimer(answerLimit, reportRefusal)
  const request = { ...untouched }
  let state = {}
  let army = null
  const render = () => page.paint(state, request)
  function stopLimits() {
    quoteLimit.stop()
    upgradeLimit.stop()
  }
  function close() {
    if (request.pending || army === null) return
    stopLimits()
    army = null
    page.unmount()
  }
  function reportMissingQuote() {
    if (request.quote) return
    request.message = missingQuote()
    render()
  }
  function reportRefusal() {
    if (!request.pending || request.running) return
    refuseUpgrade(request)
    render()
  }
  function confirmUpgrade(armyId, { hash }) {
    Object.assign(request, { pending: true, running: false, message: '' })
    stopLimits()
    upgradeLimit.start()
    armyOrders.upgradeArmy(command, armyId, hash)
    if (army !== null) render()
  }
  function confirm() {
    const { quote, pending } = request
    const armyId = army
    const allowed = Boolean(state.turn) && state.heroWindow?.owned !== false
    if (pending || !allowed) {
      return
    }
    const available = armyId !== null && quote !== null
    if (available && armyUpgradeAffordable(quote, state.resources)) {
      confirmUpgrade(armyId, quote)
    }
  }
  return {
    show(armyId) {
      if (army !== null || !state.turn) return
      army = armyId
      Object.assign(request, untouched)
      page.mount()
      render()
      required(
        page.panel.querySelector('[data-army-upgrade-cancel]'),
        'upgrade cancel button',
      ).focus()
      quoteLimit.start()
      armyOrders.quoteUpgrade(command, armyId)
    },
    update(next) {
      state = next
      if (army === null) return
      const { armyUpgradeOperation, armyUpgradeQuote, turn } = state
      const finished = applyOperation(request, armyUpgradeOperation, army)
      if (!finished && armyUpgradeQuote?.armyId === army)
        applyQuote(request, armyUpgradeQuote)
      if (!finished && (turn || request.pending)) render()
      else close()
    },
    close,
  }
}
