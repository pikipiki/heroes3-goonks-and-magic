import { afterEach, expect, it, vi } from 'vitest'
import { createProgressionSession } from '../../generated/web/progression-session.mjs'
import { BANNER, selecting, towerOf } from './progression-fixtures.mts'
import type { ProgressionState } from '../../src/browser/engine/progression-schema.mts'
import type { ProgressionSession } from '../../src/browser/progression-session.types.mjs'

const SELECT = 98
const CONFIRM = 99
const CANCEL = 100
const QUERY = '5:9'
const UNKNOWN_FAMILY = 77
const send = vi.fn()

function open(dialog: ProgressionState = towerOf()): ProgressionSession {
  return createProgressionSession(send, dialog, QUERY)
}

afterEach(() => {
  vi.clearAllMocks()
})

it('waits for the engine before it accepts a new choice', () => {
  const { state, actions, receive } = open()

  actions.choose(1)

  expect(send).toHaveBeenLastCalledWith(SELECT, 1, 9)
  expect(state.read()).toMatchObject({ family: 1, requested: 1 })

  actions.confirm()
  receive(towerOf(), QUERY)

  expect(state.read().requested).toBe(1)
  expect(send).toHaveBeenCalledOnce()

  receive(selecting(towerOf(), 1), QUERY)

  expect(state.read().requested).toBeNull()

  actions.confirm()

  expect(send).toHaveBeenLastCalledWith(CONFIRM, 1, 9)
})

it('sends a purchase once until the engine answers', () => {
  const { state, actions, receive } = open()

  actions.confirm()
  actions.confirm()

  expect(send).toHaveBeenCalledExactlyOnceWith(CONFIRM, 0, 9)
  expect(state.read().confirming).toBe(true)

  receive(towerOf(), QUERY)
  actions.confirm()

  expect(send).toHaveBeenCalledTimes(2)
})

it('chooses the first improvement of another family', () => {
  const { state, actions } = open()

  actions.chooseFamily(2)

  expect(send).toHaveBeenLastCalledWith(SELECT, 1, 9)
  expect(state.read()).toMatchObject({ family: 2, requested: 1 })

  actions.chooseFamily(UNKNOWN_FAMILY)

  expect(send).toHaveBeenCalledOnce()
  expect(state.read().family).toBe(UNKNOWN_FAMILY)
})

it('repeats the selected choice without waiting for it', () => {
  const { state, actions } = open()

  actions.choose(0)

  expect(send).toHaveBeenLastCalledWith(SELECT, 0, 9)
  expect(state.read().requested).toBeNull()
})

it('ignores a locked choice and an empty purchase', () => {
  const { actions } = open(
    towerOf({ choices: [{ ...BANNER, selectable: false }] }),
  )

  actions.choose(0)
  actions.confirm()

  expect(send).not.toHaveBeenCalled()

  actions.cancel()

  expect(send).toHaveBeenLastCalledWith(CANCEL, 0, 9)
})

it('starts again for each new question of the engine', () => {
  const { state, actions, receive } = open(selecting(towerOf(), -1))

  expect(state.read().family).toBe(1)

  actions.choose(1)
  receive(towerOf({ queryId: 10, choices: [BANNER] }), '5:10')

  expect(state.read()).toMatchObject({
    family: null,
    requested: null,
    confirming: false,
    query: '5:10',
  })

  receive(towerOf({ choices: [] }), '6:9')

  expect(state.read().family).toBeNull()
})
