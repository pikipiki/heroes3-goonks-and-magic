import { chooseBattlePoint } from './battle-point-choice.mjs'
import { battleOneClick } from './battle-preferences.mjs'
import { battleOrders } from './engine/battle-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'

import type { BattlePoint } from './battle-state.mjs'
import type {
  MobileBattleSelectionOptions,
  SelectMobileBattlePoint,
} from './mobile-battle-selection.types.mjs'

const QUICK_ORDER_WINDOW = 600
const TARGET_SPELL = 3

export function createMobileBattleSelection(
  options: MobileBattleSelectionOptions,
): SelectMobileBattlePoint {
  const clock = options.clock ?? Date.now
  let quickOrderUntil = 0

  function select(point: BattlePoint): void {
    const time = clock()
    if (options.spellPending() || time < quickOrderUntil) {
      return
    }

    const choice = chooseBattlePoint({
      state: options.current(),
      capabilities: options.capabilities(),
      point,
      previous: options.getPrevious(),
      vertical: options.vertical(),
      oneClick: battleOneClick(),
    })
    if (choice.kind === 'ignored') {
      return
    }

    if (choice.kind === 'pressed') {
      options.pointer(choice.point, 1)

      return
    }

    if (choice.kind === 'refused') {
      options.setSelection(null)
      options.notify(choice.notice)

      return
    }

    options.setSelection(choice.point)
    options.setMoving(choice.kind !== 'aimed' && choice.moving)
    if (choice.kind === 'ordered') {
      quickOrderUntil = time + QUICK_ORDER_WINDOW
      options.confirm(choice.point)
      options.setSelection(null)
      options.renderControls()
      if (choice.order === 'spell') {
        options.command(orderCodes.aimSpell, TARGET_SPELL, choice.hex)
      } else {
        battleOrders.actOnHex(options.command, choice.hex)
      }

      return
    }

    if (choice.kind === 'aimed' && choice.notice) {
      options.notify(choice.notice)
    }

    if (choice.kind === 'selected') {
      options.pointer(choice.point, 0)
    }

    options.renderPanel()
    options.renderControls()
  }

  return select
}
