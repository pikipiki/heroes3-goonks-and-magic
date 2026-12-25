import { afterEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createWogOptions } from '../../generated/web/wog-options.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

const ANSWER_LIMIT = 10_000
const SETTLED = { requestedRule: null, ruleFailed: false }

function setupRules() {
  const limits = controlNetworkLimits()
  const send = vi.fn()
  const onChange = vi.fn()

  return { limits, send, onChange, rules: createWogOptions({ send, onChange }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

it('sends one rule at a time and waits for its value', () => {
  const { rules, send, onChange } = setupRules()

  rules.choose(1, 1)
  rules.choose(0, 1)

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.setWogRule, 1, 1)
  expect(onChange).toHaveBeenCalledOnce()

  rules.observe([1, 0])
  rules.observe(null)

  expect(rules.read()).toEqual({
    requestedRule: { index: 1, value: 1 },
    ruleFailed: false,
  })

  rules.observe([0, 1])

  expect(rules.read()).toEqual(SETTLED)
})

it('says when the engine does not answer, until the next choice', async () => {
  const { limits, rules, onChange } = setupRules()

  rules.choose(1, 1)
  await reachLimit(limits, ANSWER_LIMIT)

  expect(onChange).toHaveBeenCalledTimes(2)
  expect(rules.read()).toEqual({ requestedRule: null, ruleFailed: true })

  rules.observe([0, 1])

  expect(rules.read().ruleFailed).toBe(true)

  rules.choose(1, 0)

  expect(rules.read().ruleFailed).toBe(false)
})

it('forgets the limit once the engine has answered', async () => {
  const { limits, rules, onChange } = setupRules()

  rules.choose(1, 1)
  rules.observe([0, 1])
  await reachLimit(limits, ANSWER_LIMIT)

  expect(onChange).toHaveBeenCalledOnce()
  expect(rules.read()).toEqual(SETTLED)
})
