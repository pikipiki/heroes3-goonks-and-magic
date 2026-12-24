import { runInNewContext } from 'node:vm'
import { setFlagsFromString } from 'node:v8'
import { afterEach, expect, it, vi } from 'vitest'
import { startWait } from '../../web/timed-wait.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

setFlagsFromString('--expose-gc')
const collectGarbage = runInNewContext('gc')
const nextTurn = () => new Promise((resolve) => setImmediate(resolve))

afterEach(() => vi.restoreAllMocks())

function watchSignals() {
  const signals = []
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const signal = {
      addEventListener(name, listener) {
        this[name] = listener
      },
    }
    signals.push(new WeakRef(signal))
    return signal
  })
  return { signals, forget: () => timeout.mockClear() }
}

async function freeMemory() {
  await nextTurn()
  collectGarbage()
  await nextTurn()
}

it('finishes once the requested duration has passed', async () => {
  const limits = controlNetworkLimits()
  const ended = vi.fn()
  startWait(1500).finished.then(ended)
  await nextTurn()
  expect(limits.map(({ duration }) => duration)).toEqual([1500])
  expect(ended).not.toHaveBeenCalled()
  limits[0].expire()
  await nextTurn()
  expect(ended).toHaveBeenCalledOnce()
})

it('never finishes after a cancellation', async () => {
  const limits = controlNetworkLimits()
  const ended = vi.fn()
  const wait = startWait(400)
  wait.finished.then(ended)
  wait.cancel()
  limits[0].expire()
  await nextTurn()
  expect(ended).not.toHaveBeenCalled()
})

it('keeps a running signal when the browser frees memory', async () => {
  const { signals, forget } = watchSignals()
  const ended = vi.fn()
  startWait(400).finished.then(ended)
  forget()
  await freeMemory()
  signals[0].deref().abort()
  await nextTurn()
  expect(ended).toHaveBeenCalledOnce()
})

it('lets the browser free a cancelled or finished signal', async () => {
  const { signals, forget } = watchSignals()
  startWait(400).cancel()
  startWait(400)
  signals[1].deref().abort()
  forget()
  await freeMemory()
  expect(signals.map((signal) => signal.deref())).toEqual([
    undefined,
    undefined,
  ])
})
