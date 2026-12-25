import { afterEach, expect, it, vi } from 'vitest'
import { createTimer, startWait } from '../../web/timed-wait.mjs'
import { freeMemory, nextTurn } from './memory-fixture.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'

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

it('runs a timer action once its duration has passed', async () => {
  const limits = controlNetworkLimits()
  const action = vi.fn()
  const timer = createTimer(4000, action)

  timer.stop()

  expect(timer.running).toBe(false)

  timer.start()

  expect(timer.running).toBe(true)
  expect(limits.map(({ duration }) => duration)).toEqual([4000])

  await passLimits(limits)

  expect(action).toHaveBeenCalledOnce()
  expect(timer.running).toBe(true)

  timer.stop()

  expect(timer.running).toBe(false)
})

it('forgets a stopped timer and starts a new one', async () => {
  const limits = controlNetworkLimits()
  const action = vi.fn()
  const timer = createTimer(200, action)

  timer.start()
  timer.stop()
  await passLimits(limits)

  expect(action).not.toHaveBeenCalled()

  timer.start()
  await passLimits(limits)

  expect(action).toHaveBeenCalledOnce()
})
