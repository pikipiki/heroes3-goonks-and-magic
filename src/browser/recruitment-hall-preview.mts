import { recruitmentOrders } from './engine/town-orders.mjs'
import type { HallUnit } from './recruitment-stock.mjs'
import { startWait, type TimedWait } from './timed-wait.mjs'

export interface HallPreview {
  readonly schedule: (unit: HallUnit) => void
  readonly cancel: () => void
}

export function createPreview(
  command: (action: number, level: number, unit: number) => void,
): HallPreview {
  let wait: TimedWait | undefined

  const cancel = () => wait?.cancel()

  return {
    schedule({ level, id: unitId }) {
      cancel()
      wait = startWait(320)
      void wait.finished.then(() =>
        recruitmentOrders.selectCreature(command, level, unitId),
      )
    },
    cancel,
  }
}
