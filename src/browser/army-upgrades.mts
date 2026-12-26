import { armyOrders } from './engine/army-orders.mjs'
import {
  armyUpgradeAffordable,
  createUpgradePage,
} from './army-upgrade-page.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type {
  UpgradeOperation,
  UpgradePortraitSource,
  UpgradeQuote,
  UpgradeRequest,
  UpgradeState,
} from './army-upgrade-page.types.mjs'

export {
  armyUpgradeAffordable,
  armyUpgradeUnavailableMessage,
} from './army-upgrade-page.mjs'

interface UpgradeOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly portraitSource?: UpgradePortraitSource
}

const answerLimit = 5000
const untouched: UpgradeRequest = {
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

function stopWaiting(request: UpgradeRequest, message: string) {
  request.pending = false
  request.message = message
}

function applyOperation(
  request: UpgradeRequest,
  operation: UpgradeOperation | null | undefined,
  army: number,
) {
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

function applyQuote(request: UpgradeRequest, quote: UpgradeQuote) {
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

const refuseUpgrade = (request: UpgradeRequest) =>
  stopWaiting(request, readMessage('armyUpgrade.refused', getLanguage()))

const missingQuote = () =>
  readMessage('armyUpgrade.missingQuote', getLanguage())

export function createArmyUpgrades({
  root,
  command,
  portraitSource,
}: UpgradeOptions) {
  const page = createUpgradePage(root, { confirm, close }, portraitSource)
  const quoteLimit = createTimer(answerLimit, reportMissingQuote)
  const upgradeLimit = createTimer(answerLimit, reportRefusal)
  const request: UpgradeRequest = { ...untouched }
  let state: UpgradeState = {}
  let army: number | null = null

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

  function confirmUpgrade(armyId: number, { hash }: UpgradeQuote) {
    Object.assign(request, { pending: true, running: false, message: '' })
    stopLimits()
    upgradeLimit.start()
    armyOrders.upgradeArmy(command, armyId, hash)
    if (army !== null) render()
  }

  function confirm(): void {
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
    show(armyId: number) {
      if (army !== null || !state.turn) return

      army = armyId
      Object.assign(request, untouched)
      page.mount()
      render()
      required(
        page.panel.querySelector<HTMLElement>('[data-army-upgrade-cancel]'),
        'upgrade cancel button',
      ).focus()
      quoteLimit.start()
      armyOrders.quoteUpgrade(command, armyId)
    },
    update(next: UpgradeState) {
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
