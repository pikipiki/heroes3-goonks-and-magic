import { recruitmentOrders } from './engine/town-orders.mjs'
import { startWait } from './timed-wait.mjs'
export function createPreview(command) {
  let wait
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
