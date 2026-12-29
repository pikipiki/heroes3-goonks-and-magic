import { orderCodes } from './engine/order-codes.mjs'
import { opensMobileWindow } from './hero-transition.mjs'

import type { SendOrder } from './engine/order-codes.mjs'
import type { MobileOrdersOptions } from './mobile-orders.types.mjs'

export function createMobileOrders(options: MobileOrdersOptions): SendOrder {
  function command(
    order: number,
    first = 0,
    second = 0,
    third = 0,
    fourth = 0,
    fifth = 0,
  ): void {
    const state = options.current()
    const inTown = state.mode === 'town'
    if (inTown && order === orderCodes.constructBuilding) {
      options.construction.begin({ town: state.armyTownId, id: first })
    }

    if (inTown && order === orderCodes.cancel) {
      options.forgetBuilding()
    }

    options.launch.begin(order, options.current().mode)
    options.feedback.begin(order, options.current())
    if (opensMobileWindow(order, first)) {
      options.beginTransition(options.current().mode)
    }

    options.sendOrder(order, first, second, third, fourth, fifth)
  }

  return command
}
