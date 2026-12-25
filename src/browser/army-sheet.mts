import {
  renderArmyPanel,
  type ArmyMove,
  type ArmyPanel,
} from './army-panel.mjs'
import type { TroopAction } from './army-panel-dock.mjs'
import type { Army, TroopPortrait } from './army-slot.mjs'
import { armyOrders } from './engine/army-orders.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

export interface ArmySheetState {
  readonly mode: string
  readonly turn?: boolean
  readonly armies?: readonly Army[]
  readonly armyTownId?: number | null
}

export interface ArmySheetOptions {
  readonly sheet: Element
  readonly body: HTMLElement
  readonly getState: () => ArmySheetState
  readonly openSheet: (kind: string, title: string) => void
  readonly canInspect: () => boolean
  readonly send: SendOrder
  readonly notify: (message: string) => void
  readonly portrait: TroopPortrait
  readonly onUpgradeAll: (army: number) => void
  readonly onManage: TroopAction
}

export interface ArmySheet {
  readonly open: () => void
  readonly follow: (changedTurn: boolean) => void
  readonly forget: () => void
}

interface TroopFocus {
  readonly army: string | undefined
  readonly slot: string | undefined
}

interface Receipt {
  readonly message: string
  readonly deadline: number
}

interface SheetSession {
  readonly options: ArmySheetOptions
  panel: ArmyPanel | null
  signature: string
  receipt: Receipt | null
  target: TroopFocus | null
}

const receiptTime = 8000
const title = 'Organiser les armées'
const refusals = {
  transfer: 'Aucun changement confirmé. Vérifie les emplacements disponibles.',
  move: 'Aucun changement confirmé. Vérifie la destination et réessaie.',
}

const armiesOf = ({ options }: SheetSession) => options.getState().armies ?? []

function waitForReceipt(session: SheetSession, message: string) {
  session.options.sheet.setAttribute('aria-busy', 'true')
  session.receipt = { message, deadline: Date.now() + receiptTime }
}

function forgetReceipt(session: SheetSession) {
  session.receipt = null
  session.target = null
  session.options.sheet.removeAttribute('aria-busy')
}

function moveTroop(session: SheetSession, move: ArmyMove) {
  const { fromArmy, fromSlot, toArmy, toSlot, amount } = move
  const { send } = session.options
  const from = { armyId: fromArmy, slot: fromSlot }
  const target = { armyId: toArmy, slot: toSlot }
  session.target = { army: String(toArmy), slot: String(toSlot) }
  waitForReceipt(session, refusals.move)
  if (amount) armyOrders.splitTroop(send, from, target, amount)
  else armyOrders.moveTroop(send, from, target)
}

function render(session: SheetSession) {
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

function focusedTroop(): TroopFocus {
  const { army, slot } =
    document.querySelector<HTMLElement>(':focus')?.dataset ?? {}

  return { army, slot }
}

function focusTroop(body: Element, { army, slot }: TroopFocus) {
  if (army === undefined || slot === undefined) return

  body
    .querySelector<HTMLElement>(`[data-army="${army}"][data-slot="${slot}"]`)
    ?.focus({ preventScroll: true })
}

function refresh(session: SheetSession, recreate: boolean) {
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

export function createArmySheet(options: ArmySheetOptions): ArmySheet {
  const session: SheetSession = {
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
