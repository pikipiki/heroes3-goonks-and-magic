import { lobbyOrders } from './engine/game-orders.mjs'
import { createTimer } from './timed-wait.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { RuleRequest } from './lobby-locks.types.mjs'

export interface RuleRequests {
  readonly requestedRule: RuleRequest | null
  readonly ruleFailed: boolean
}

export interface WogOptions {
  readonly read: () => RuleRequests
  readonly observe: (values: readonly number[] | null | undefined) => void
  readonly forget: () => void
  readonly choose: (index: number, value: number) => void
}

export interface WogOptionsSettings {
  readonly send: SendOrder
  readonly onChange: () => void
}

const ANSWER_LIMIT = 10_000

export function createWogOptions({
  send,
  onChange,
}: WogOptionsSettings): WogOptions {
  const answer = createTimer(ANSWER_LIMIT, giveUp)
  let requestedRule: RuleRequest | null = null
  let ruleFailed = false

  function finish(hasFailed: boolean): void {
    answer.stop()
    requestedRule = null
    ruleFailed = hasFailed
  }

  function giveUp(): void {
    finish(true)
    onChange()
  }

  function forget(): void {
    finish(false)
  }

  function read(): RuleRequests {
    return { requestedRule, ruleFailed }
  }

  function observe(values: readonly number[] | null | undefined): void {
    if (
      requestedRule &&
      values?.[requestedRule.index] === requestedRule.value
    ) {
      forget()
    }
  }

  function choose(index: number, value: number): void {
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
