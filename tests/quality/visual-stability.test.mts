import { expect, test, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import {
  classifyFailures,
  describeFailure,
  recheckCachedReference,
} from './visual/stability.mts'

test('skips the second capture when nothing failed', async () => {
  const recapture = vi.fn<(screens: ReadonlySet<string>) => void>()

  expect(await classifyFailures([], { recapture })).toEqual([])
  expect(recapture).not.toHaveBeenCalled()
})

test('recaptures each failing screen once and flags unstable captures', async () => {
  const recapture = vi.fn<(screens: ReadonlySet<string>) => void>()
  const failures = [
    { file: 'a-guild-fr-360.png', changedPixels: 900 },
    { file: 'a-guild-en-360.png', changedPixels: 800 },
    { file: 'a-boot-fr-820.png', changedPixels: 40 },
  ]
  const classified = await classifyFailures(failures, {
    screenOf: (file) => required(file.split('-')[1], 'comparison screen'),
    recapture,
    compare: async (file) => (file.includes('boot') ? 0 : 120),
  })

  expect(recapture).toHaveBeenCalledOnce()

  if (recapture.mock.calls[0] === undefined) {
    throw new Error('Expected a visual recapture call')
  }

  expect([...recapture.mock.calls[0][0]]).toEqual(['guild', 'boot'])
  expect(classified.map(({ unstable }) => unstable)).toEqual([
    true,
    true,
    false,
  ])

  if (classified[0] === undefined || classified[2] === undefined) {
    throw new Error('Expected visual comparison results')
  }

  expect(describeFailure(classified[0])).toBe(
    'Capture instable sur a-guild-fr-360.png : deux captures du même commit diffèrent de 120 pixels (écart avec la référence : 900).',
  )
  expect(describeFailure(classified[2])).toBe(
    'a-boot-fr-820.png: 40 differing pixels',
  )
})

test('recaptures only stable mismatches and records fresh reference differences', async () => {
  const recapture = vi.fn<(screens: ReadonlySet<string>) => void>()
  const compare = vi.fn(async (file: string): Promise<number> =>
    file === 'matching.png' ? 0 : 800,
  )
  const options = { screenOf: () => 'mithril-prices-open', recapture, compare }
  const unstable = { file: 'unstable.png', unstable: true }

  expect(await recheckCachedReference([unstable], options)).toEqual(new Map())
  expect(recapture).not.toHaveBeenCalled()

  const results = await recheckCachedReference(
    [
      unstable,
      { file: 'matching.png', unstable: false },
      { file: 'different.png', unstable: false },
    ],
    options,
  )

  expect(recapture).toHaveBeenCalledExactlyOnceWith(
    new Set(['mithril-prices-open']),
  )
  expect(compare.mock.calls.flat()).toEqual(['matching.png', 'different.png'])
  expect(results).toEqual(
    new Map([
      ['matching.png', 0],
      ['different.png', 800],
    ]),
  )
})

test('keeps the cached comparison when the fresh reference capture fails', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const compare = vi.fn<(file: string) => Promise<number>>()
  const results = await recheckCachedReference(
    [{ file: 'hall.png', unstable: false }],
    {
      screenOf: () => 'hall',
      recapture: async () => {
        throw new Error('Screen capture failed for phone-320-fr')
      },
      compare,
    },
  )

  expect(results).toEqual(new Map())
  expect(compare).not.toHaveBeenCalled()
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    'Fresh reference capture failed, the cached reference is kept: Screen capture failed for phone-320-fr',
  )

  warn.mockRestore()
})
