import { armyOrders } from './engine/army-orders.mjs'
import { adviseCreatureExchange } from './creature-exchange-advisor.mjs'
import {
  clearSelection,
  heroAt,
  itemAt,
  selectedLimit,
  showsTroops,
  slotsOf,
  splitLimit,
  transferLimit,
} from './exchange-data.mjs'
import type { ExchangeItem, Selection } from './exchange-data.mjs'
import {
  createClosingActions,
  createDismissAction,
  createTransferAction,
} from './exchange-orders.mjs'
import type { ActionOptions, ButtonAction } from './exchange-orders.mjs'
import { required } from './required-value.mjs'

function readSlotAddress(address = ''): readonly [number, number] {
  const [side = Number.NaN, slot = Number.NaN] = address.split(':').map(Number)

  return [side, slot]
}

const isSelected = (
  selection: Selection | null,
  { id: itemId, side, slot }: Selection,
) =>
  selection?.side === side && selection.slot === slot && selection.id === itemId

function createAdviceAction({ screen, view }: ActionOptions): ButtonAction {
  const { french, session } = screen

  return (button) => {
    const [side, slot] = readSlotAddress(button.dataset['exchangeAdvice'])
    const unit = session.heroes[side]?.roster.find(
      (entry) => entry.slot === slot,
    )
    const receiver = session.heroes[1]
    if (!showsTroops(session) || !unit?.name || !receiver) return

    const advice = adviseCreatureExchange(
      unit,
      receiver.roster,
      french ? 'fr' : 'en',
    )
    if (!advice) return

    const target = receiver.roster.find(
      (entry) => entry.slot === advice.targetSlot,
    )
    const reachable =
      !session.pending &&
      !!receiver.owned &&
      (!target?.name || receiver.withdrawAllowed !== false)
    const quantity =
      target && reachable ? transferLimit(session, unit, side, 1, target) : 0
    const select =
      target && quantity > 0
        ? () => {
            session.source = { side, slot: unit.slot, id: unit.id }
            session.destination = { side: 1, slot: target.slot, id: target.id }
            session.quantity = quantity
            session.splitMode = false
            view.render()
          }
        : null
    view.showAdvice({ unit, advice, select })
  }
}

function createQuantityActions({ screen, view }: ActionOptions) {
  const { session } = screen

  function mostTroops() {
    const { destination } = session
    if (!destination) return splitLimit(session)

    const target = required(itemAt(session, destination), 'destination')

    return selectedLimit(session, destination.side, target)
  }

  return {
    split() {
      session.splitMode = true
      const most = splitLimit(session)
      if (session.quantity < 1 || session.quantity >= most)
        session.quantity = Math.max(1, Math.floor(most / 2))

      view.render()
    },
    step(button: HTMLButtonElement) {
      const wanted =
        session.quantity + Number(button.dataset['exchangeQtyDelta'])
      session.quantity = Math.max(1, Math.min(mostTroops(), wanted))
      view.render()
    },
  }
}

function createSelectionActions({ panel, screen, view }: ActionOptions) {
  const { session } = screen

  function refresh() {
    session.message = ''
    view.render()
  }

  function chooseSlot(selection: Selection, item: ExchangeItem) {
    const { joining, source, splitMode } = session
    const { side } = selection
    if (isSelected(source, selection)) {
      clearSelection(session)

      return
    }

    if (isSelected(session.destination, selection)) {
      session.destination = null
      session.quantity = 1

      return
    }

    const blockedSelfSwap =
      joining && source?.side === 1 && side === 1 && !!item.name
    const limit = blockedSelfSwap ? 0 : selectedLimit(session, side, item)
    if (limit > 0) {
      session.destination = selection
      session.quantity = splitMode
        ? Math.max(1, Math.min(limit, session.quantity))
        : limit
    } else if (item.name) {
      clearSelection(session)
      session.source = selection
    }
  }

  return {
    refresh,
    reset() {
      if (session.splitMode) session.splitMode = false
      else clearSelection(session)

      refresh()
    },
    showTab(tab: string) {
      session.tab = tab
      clearSelection(session)
      required(
        panel.querySelector('.exchange-inventories'),
        'exchange inventories',
      ).scrollTop = 0
      refresh()
    },
    showSlot(address: string) {
      const [side, slot] = readSlotAddress(address)
      const item = slotsOf(session, side)?.find((entry) => entry.slot === slot)
      if (!item) return

      chooseSlot({ side, slot, id: item.id }, item)
      refresh()
    },
  }
}

export function createExchangeActions(options: ActionOptions) {
  const { command, screen } = options
  const { session } = screen
  const amounts = createQuantityActions(options)
  const closing = createClosingActions(options)
  const selection = createSelectionActions(options)

  function openDetails() {
    const { source } = session
    const troop = itemAt(session, source)
    if (source && troop?.name && showsTroops(session))
      armyOrders.inspectTroop(
        command,
        heroAt(session, source.side).id,
        troop.slot,
      )
  }

  const actions: readonly (readonly [string, ButtonAction])[] = [
    ['data-exchange-advice', createAdviceAction(options)],
    ['data-exchange-split', amounts.split],
    ['data-exchange-qty-delta', amounts.step],
    ['data-exchange-details', openDetails],
    ['data-exchange-dismiss', createDismissAction(options)],
    ['data-exchange-skip', closing.skip],
    ['data-exchange-cancel-finish', closing.cancel],
    ['data-exchange-commit-joined', closing.commitJoined],
    ['data-exchange-close', closing.close],
    ['data-exchange-commit-finish', closing.close],
    ['data-exchange-confirm', createTransferAction(options)],
    ['data-exchange-reset', selection.reset],
  ]

  return async (button: HTMLButtonElement): Promise<void> => {
    if (button.disabled || session.closing || session.held) return

    const action = actions.find(([name]) => button.hasAttribute(name))
    const { exchangeSlot, exchangeTab } = button.dataset
    if (action) await action[1](button)
    else if (exchangeTab) selection.showTab(exchangeTab)
    else if (exchangeSlot) selection.showSlot(exchangeSlot)
    else selection.refresh()
  }
}
