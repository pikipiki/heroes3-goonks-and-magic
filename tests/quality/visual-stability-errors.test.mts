import { expect, it, vi } from 'vitest'
import {
  classifyFailures,
  recheckCachedReference,
} from './visual/stability.mts'

const SCREEN = 'market'
const FAILURE = { file: 'market.png', changedPixels: 1, unstable: false }

function screenOf(): string {
  return SCREEN
}

it.each([
  ['screenOf', 'Missing screen selector'],
  ['compare', 'Missing capture comparator'],
])(
  'rejects a JavaScript caller missing %s before starting a capture',
  async (property, message) => {
    const recapture = vi.fn<() => void>()
    const compare = vi.fn<() => Promise<number>>()
    const options = { recapture, compare, screenOf }

    Reflect.deleteProperty(options, property)

    await expect(classifyFailures([FAILURE], options)).rejects.toThrow(message)
    expect(recapture).not.toHaveBeenCalled()
    expect(compare).not.toHaveBeenCalled()
  },
)

it('rejects a non-error capture failure before reading its message', async () => {
  const recapture = vi.fn<() => Promise<void>>().mockRejectedValue(null)
  const compare = vi.fn<() => Promise<number>>()

  await expect(
    recheckCachedReference([FAILURE], { screenOf, recapture, compare }),
  ).rejects.toThrow('Expected reference capture error')
  expect(recapture).toHaveBeenCalledWith(new Set([SCREEN]))
  expect(compare).not.toHaveBeenCalled()
})
