import { armyOrders, exchangeOrders } from './engine/army-orders.mjs'
import {
  canDismissTroop,
  clearSelection,
  heroAt,
  isTroop,
  itemAt,
  selectedLimit,
  showsTroops,
  troopSwap,
} from './exchange-data.mjs'
import type { ExchangeItem, Selection } from './exchange-data.mjs'
import type { ExchangeReceipts } from './exchange-receipts.mjs'
import { translate } from './exchange-slot-markup.mjs'
import type { ExchangeScreen } from './exchange-slot-markup.mjs'
import type { ExchangeView } from './exchange-view.mjs'
import { requestMaterialConfirmation } from './ui/material-components.mjs'

export interface ActionOptions {
  readonly root: HTMLElement
  readonly panel: HTMLElement
  readonly screen: ExchangeScreen
  readonly view: ExchangeView
  readonly receipts: ExchangeReceipts
  readonly command: (action: number, ...values: number[]) => void
}

export type ButtonAction = (button: HTMLButtonElement) => void | Promise<void>

export function createDismissAction(options: ActionOptions): ButtonAction {
  const { command, receipts, root, screen, view } = options
  const { session } = screen

  function readTroop(selection: Selection | null) {
    const hero = selection ? session.heroes[selection.side] : undefined
    const troop = itemAt(session, selection)

    return hero && troop && canDismissTroop(session, hero, troop)
      ? { hero, troop, count: Number(troop.count), unitId: Number(troop.id) }
      : null
  }

  return async () => {
    const selection = session.source
    const chosen = readTroop(selection)
    if (!selection || !chosen) return

    const { count, hero, troop, unitId } = chosen
    const confirmed = await requestMaterialConfirmation({
      container: root,
      title: translate(screen, 'Renvoyer cette troupe ?', 'Dismiss this unit?'),
      message: translate(
        screen,
        `Toutes les créatures (${troop.name} × ${count}) quitteront définitivement ton armée. Confirmer ?`,
        `Are you sure you want to dismiss ${troop.name} × ${count}? They will leave your army permanently.`,
      ),
      confirmLabel: translate(screen, 'Renvoyer', 'Dismiss'),
      cancelLabel: translate(screen, 'Annuler', 'Cancel'),
    })
    if (!confirmed || session.closing || session.held) return

    if (!view.isMounted() || session.source !== selection) return

    const current = readTroop(selection)
    if (current?.hero.id !== hero.id || current.count !== count) return

    const { side } = selection
    const { slot } = troop
    receipts.waitFor(
      { side, slot, id: troop.id, count: 0 },
      translate(
        screen,
        'Renvoi non confirmé. Réessaie.',
        'Dismissal not confirmed. Retry.',
      ),
    )
    armyOrders.dismissTroop(command, { armyId: hero.id, slot }, unitId, count)
    clearSelection(session)
    view.render()
  }
}

export function createClosingActions(options: ActionOptions) {
  const { panel, receipts, root, screen, view } = options
  const { session } = screen

  async function skip() {
    const offered = session.heroes
    const confirmed = await requestMaterialConfirmation({
      container: root,
      title: translate(screen, 'Ne rien transférer ?', 'Transfer nothing?'),
      message: translate(
        screen,
        'Les créatures en attente ne rejoindront pas ton armée. Continuer sans rien transférer ?',
        'The waiting creatures will not join your army. Continue without transferring?',
      ),
      confirmLabel: translate(screen, 'Ne rien transférer', 'Transfer nothing'),
      cancelLabel: translate(screen, 'Annuler', 'Cancel'),
    })
    if (!confirmed || session.heroes !== offered) return

    if (session.held || session.closing || !view.isMounted()) return

    receipts.beginClose()
  }

  function close() {
    const { confirmFinish, joining } = session
    if (!joining || confirmFinish || !heroAt(session, 0).roster.some(isTroop)) {
      receipts.beginClose()

      return
    }

    session.confirmFinish = true
    view.render()
    panel
      .querySelector<HTMLButtonElement>('[data-exchange-cancel-finish]')
      ?.focus()
  }

  return {
    skip,
    close,
    cancel() {
      session.confirmFinish = false
      view.render()
    },
    commitJoined() {
      if (!session.pending) receipts.beginClose()
    },
  }
}

export function createTransferAction(options: ActionOptions): ButtonAction {
  const { command, receipts, screen, view } = options
  const { session } = screen

  function send(
    source: Selection,
    destination: Selection,
    item: ExchangeItem,
    target: ExchangeItem,
  ) {
    const itemId = Number(item.id)
    if (!showsTroops(session)) {
      const targetId = target.id ?? -1
      const move = {
        side: source.side,
        slot: item.slot,
        targetSlot: target.slot,
      }
      exchangeOrders.moveArtifact(command, move, itemId, targetId)

      return
    }

    const rearranges = session.troopsOnly && source.side === destination.side
    const side = source.side + (rearranges ? 2 : 0)
    const move = { side, slot: item.slot, targetSlot: target.slot }
    exchangeOrders.moveTroop(command, move, session.quantity, itemId)
  }

  function expectedCount(item: ExchangeItem, target: ExchangeItem) {
    if (!showsTroops(session)) return undefined

    const { quantity } = session

    return troopSwap(item, target) ? quantity : (target.count || 0) + quantity
  }

  return () => {
    const { destination, joining, pending, quantity, source } = session
    if (pending || !source || !destination) return

    const item = itemAt(session, source)
    const target = itemAt(session, destination)
    if (!item || !target || quantity < 1) return

    if (quantity > selectedLimit(session, destination.side, target)) return

    receipts.waitFor(
      {
        side: destination.side,
        slot: target.slot,
        id: item.id,
        count: expectedCount(item, target),
        transferredBetweenArmies: joining && source.side !== destination.side,
      },
      translate(
        screen,
        'Transfert non confirmé. Réessaie.',
        'Transfer not confirmed. Retry.',
      ),
    )
    session.message = ''
    send(source, destination, item, target)
    if (session.pending) view.render()
  }
}
