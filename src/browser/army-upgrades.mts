import { armyOrders } from './engine/army-orders.mjs'
import {
  armyUpgradeAffordable,
  createUpgradePage,
  type Portrait,
  type UpgradeOperation,
  type UpgradeQuote,
  type UpgradeRequest,
  type UpgradeState,
} from './army-upgrade-page.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import { uiText, useScreenComponents } from './ui/material-components.mjs'

export {
  armyUpgradeAffordable,
  armyUpgradeUnavailableMessage,
} from './army-upgrade-page.mjs'

interface UpgradeOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly portrait?: Portrait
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
    stopWaiting(
      request,
      uiText(
        'Upgrade interrupted. Already completed evolutions are retained. Close and check the army.',
        'Amélioration interrompue. Les évolutions déjà effectuées sont conservées. Ferme et vérifie l’armée.',
      ),
    )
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
    stopWaiting(
      request,
      uiText(
        'The army or cost changed. Review and confirm again.',
        'L’armée ou le coût a changé. Vérifie puis confirme à nouveau.',
      ),
    )

  if (!request.pending && !request.failed) request.quote = quote

  if (quote.status === 'unavailable' && request.pending)
    stopWaiting(
      request,
      uiText(
        'Upgrade unavailable. Check the army and resources.',
        'Amélioration indisponible. Vérifie l’armée et les ressources.',
      ),
    )
}

const refuseUpgrade = (request: UpgradeRequest) =>
  stopWaiting(
    request,
    uiText(
      'Upgrade not accepted. Close and request a new quote.',
      'Amélioration non acceptée. Ferme et demande un nouveau devis.',
    ),
  )

const missingQuote = () =>
  uiText(
    'No quote received. Close and try again.',
    'Devis non reçu. Ferme puis réessaie.',
  )

export function createArmyUpgrades({
  root,
  command,
  portrait = () => '',
}: UpgradeOptions) {
  const page = createUpgradePage(root, portrait)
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

  page.panel.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    if (button.hasAttribute('data-army-upgrade-cancel')) close()
    else if (
      button.hasAttribute('data-army-upgrade-confirm') &&
      armyUpgradeAffordable(request.quote, state.resources) &&
      state.turn
    )
      confirmUpgrade(required(army, 'army'), required(request.quote, 'quote'))
  })

  return {
    show(armyId: number) {
      if (army !== null || !state.turn) return

      army = armyId
      Object.assign(request, untouched)
      page.mount()
      render()
      useScreenComponents(page.panel)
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
