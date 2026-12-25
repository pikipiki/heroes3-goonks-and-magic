import { lobbyOrders } from './engine/game-orders.mjs'
import { createTimer } from './timed-wait.mjs'
const ANSWER_LIMIT = 10_000
export function createWogOptions({ send, onChange }) {
  const answer = createTimer(ANSWER_LIMIT, giveUp)
  let requestedRule = null
  let ruleFailed = false
  function finish(hasFailed) {
    answer.stop()
    requestedRule = null
    ruleFailed = hasFailed
  }
  function giveUp() {
    finish(true)
    onChange()
  }
  function forget() {
    finish(false)
  }
  function read() {
    return { requestedRule, ruleFailed }
  }
  function observe(values) {
    if (
      requestedRule &&
      values?.[requestedRule.index] === requestedRule.value
    ) {
      forget()
    }
  }
  function choose(index, value) {
    if (requestedRule) {
      return
    }
    requestedRule = { index, value }
    ruleFailed = false
    answer.start()
    onChange()
    lobbyOrders.setWogRule(send, index, value)
  }
  return { read, observe, forget, choose }
}
