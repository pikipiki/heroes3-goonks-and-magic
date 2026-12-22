import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDeliveredTap } from '../../work/browser-tests/delivered-tap.mjs'

let report
let installed

const page = {
  async exposeBinding(name, callback) {
    expect(name).toBe('reportPointerDown')
    report = callback
  },
  async addInitScript(script) {
    installed = script
  },
}
const targetReceiving = (...deliveries) => ({
  tap: vi.fn(async () => {
    if (deliveries.shift()) report()
  }),
})

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('reports each pointer of the page', async () => {
  await createDeliveredTap(page)
  const reportPointerDown = vi.fn()
  vi.stubGlobal('reportPointerDown', reportPointerDown)
  vi.stubGlobal('window', new EventTarget())
  installed()
  window.dispatchEvent(new Event('pointerdown'))
  expect(reportPointerDown).toHaveBeenCalledOnce()
})

it('taps once when the page receives the pointer', async () => {
  const tap = await createDeliveredTap(page)
  const target = targetReceiving(true)
  await tap(target, { timeout: 20 })
  expect(target.tap).toHaveBeenCalledExactlyOnceWith({ timeout: 20 })
  expect(console.warn).not.toHaveBeenCalled()
})

it('taps again only after a dropped tap', async () => {
  const tap = await createDeliveredTap(page, { limit: 5 })
  const target = targetReceiving(false, true)
  await tap(target)
  expect(target.tap).toHaveBeenCalledTimes(2)
  expect(console.warn).toHaveBeenCalledOnce()
})

it('fails when two taps never reach the page', async () => {
  const tap = await createDeliveredTap(page, { limit: 5 })
  const target = targetReceiving(false, false)
  await expect(tap(target)).rejects.toThrow('no pointer event after two taps')
  expect(target.tap).toHaveBeenCalledTimes(2)
})

it('keeps the error of an impossible tap without another attempt', async () => {
  const tap = await createDeliveredTap(page)
  const failure = new Error('Timeout')
  const target = { tap: vi.fn().mockRejectedValue(failure) }
  await expect(tap(target)).rejects.toBe(failure)
  expect(target.tap).toHaveBeenCalledOnce()
})
