import { renderArmyPanel } from './army-panel.mjs'
import { armyOrders } from './engine/army-orders.mjs'
const receiptTime = 8000
const title = 'Organiser les armées'
const refusals = {
  transfer: 'Aucun changement confirmé. Vérifie les emplacements disponibles.',
  move: 'Aucun changement confirmé. Vérifie la destination et réessaie.',
}
const armiesOf = ({ options }) => options.getState().armies ?? []
function waitForReceipt(session, message) {
  session.options.sheet.setAttribute('aria-busy', 'true')
  session.receipt = { message, deadline: Date.now() + receiptTime }
}
function forgetReceipt(session) {
  session.receipt = null
  session.target = null
  session.options.sheet.removeAttribute('aria-busy')
}
function moveTroop(session, move) {
  const { fromArmy, fromSlot, toArmy, toSlot, amount } = move
  const { send } = session.options
  const from = { armyId: fromArmy, slot: fromSlot }
  const target = { armyId: toArmy, slot: toSlot }
  session.target = { army: String(toArmy), slot: String(toSlot) }
  waitForReceipt(session, refusals.move)
  if (amount) armyOrders.splitTroop(send, from, target, amount)
  else armyOrders.moveTroop(send, from, target)
}
function render(session) {
  const { options } = session
  const { body, send, portrait, notify, onUpgradeAll, onManage } = options
  const { mode, turn, armyTownId } = options.getState()
  const armies = armiesOf(session)
  session.signature = JSON.stringify(armies)
  session.panel = renderArmyPanel({
    body,
    armies,
    portrait,
    showVisitorPlaceholder: mode === 'town' || Number.isInteger(armyTownId),
    readOnly: !turn,
    onUpgradeAll,
    onManage,
    onMessage: notify,
    onInfo: (army, slot) => {
      if (options.canInspect()) armyOrders.inspectTroop(send, army, slot)
    },
    onTransferAll: (source, destination) => {
      waitForReceipt(session, refusals.transfer)
      armyOrders.swapArmies(send, source, destination)
    },
    onMove: (move) => moveTroop(session, move),
  })
}
function focusedTroop() {
  const { army, slot } = document.querySelector(':focus')?.dataset ?? {}
  return { army, slot }
}
function focusTroop(body, { army, slot }) {
  if (army === undefined || slot === undefined) return
  body
    .querySelector(`[data-army="${army}"][data-slot="${slot}"]`)
    ?.focus({ preventScroll: true })
}
function refresh(session, recreate) {
  const { body } = session.options
  const { scrollTop } = body
  const focus = session.target ?? focusedTroop()
  const armies = armiesOf(session)
  forgetReceipt(session)
  if (!recreate && session.panel?.refreshArmies(armies))
    session.signature = JSON.stringify(armies)
  else {
    render(session)
    body.scrollTop = scrollTop
  }
  focusTroop(body, focus)
}
export function createArmySheet(options) {
  const session = {
    options,
    panel: null,
    signature: '',
    receipt: null,
    target: null,
  }
  return {
    open() {
      options.openSheet('army', title)
      render(session)
    },
    follow(changedTurn) {
      const { signature, receipt } = session
      if (changedTurn || signature !== JSON.stringify(armiesOf(session))) {
        refresh(session, changedTurn)
        return
      }
      if (!receipt || Date.now() < receipt.deadline) return
      refresh(session, false)
      options.notify(receipt.message)
    },
    forget: () => forgetReceipt(session),
  }
}
