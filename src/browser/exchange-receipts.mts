import { exchangeOrders } from './engine/army-orders.mjs'
import { windowOrders } from './engine/game-orders.mjs'
import { clearSelection, itemAt } from './exchange-data.mjs'
import type { ExchangeSession, PendingTransfer } from './exchange-data.mjs'
import { startWait } from './timed-wait.mjs'

type ExpectedTransfer = Omit<PendingTransfer, 'cancel'>

interface ReceiptOptions {
  readonly session: ExchangeSession
  readonly french: boolean
  readonly command: (action: number) => void
  readonly lockControls: () => void
  readonly render: () => void
}

export interface ExchangeReceipts {
  readonly beginClose: () => void
  readonly waitFor: (expected: ExpectedTransfer, error: string) => void
  readonly settle: () => void
  readonly reset: () => void
}

const closeLimit = 4000
const receiptLimit = 8000

function startTimer(duration: number, action: () => void) {
  const wait = startWait(duration)
  void wait.finished.then(action)

  return wait.cancel
}

export function createExchangeReceipts({
  command,
  french,
  lockControls,
  render,
  session,
}: ReceiptOptions): ExchangeReceipts {
  let cancelClose = () => {}

  function renderUnlessHeld() {
    if (!session.held) render()
  }

  function finish(message: string) {
    session.pending?.cancel()
    session.pending = null
    clearSelection(session)
    session.message = message
  }

  return {
    beginClose() {
      session.closing = true
      lockControls()
      cancelClose()
      cancelClose = startTimer(closeLimit, () => {
        session.closing = false
        renderUnlessHeld()
      })
      if (session.troopsOnly) windowOrders.confirm(command)
      else exchangeOrders.finish(command)
    },
    waitFor(expected, error) {
      const cancel = startTimer(receiptLimit, () => {
        session.pending = null
        session.message = error
        renderUnlessHeld()
      })
      session.pending = { ...expected, cancel }
    },
    settle() {
      const { pending } = session
      if (!pending) return

      const receipt = itemAt(session, pending)
      if (pending.count === 0 && !receipt?.name) {
        finish(french ? 'Troupe renvoyée.' : 'Unit dismissed.')

        return
      }

      if (!receipt) return

      if (pending.count !== undefined && receipt.count !== pending.count) return

      if (pending.transferredBetweenArmies) session.joinExchanged = true

      finish(french ? 'Transfert terminé.' : 'Transfer complete.')
    },
    reset() {
      cancelClose()
      session.closing = false
      finish('')
      session.joinExchanged = false
      session.lastJoiningName = ''
    },
  }
}
