import { expect, test, vi } from 'vitest'
import {
  classifyFailures,
  describeFailure,
  recheckCachedReference,
} from './visual/stability.mjs'

test('skips the second capture when nothing failed', async () => {
  const recapture = vi.fn()
  expect(await classifyFailures([], { recapture })).toEqual([])
  expect(recapture).not.toHaveBeenCalled()
})

test('recaptures each failing screen once and flags unstable captures', async () => {
  const recapture = vi.fn()
  const failures = [
    { file: 'a-guild-fr-360.png', changedPixels: 900 },
    { file: 'a-guild-en-360.png', changedPixels: 800 },
    { file: 'a-boot-fr-820.png', changedPixels: 40 },
  ]
  const classified = await classifyFailures(failures, {
    screenOf: (file) => file.split('-')[1],
    recapture,
    compare: async (file) => (file.includes('boot') ? 0 : 120),
  })
  expect(recapture).toHaveBeenCalledOnce()
  expect([...recapture.mock.calls[0][0]]).toEqual(['guild', 'boot'])
  expect(classified.map(({ unstable }) => unstable)).toEqual([
    true,
    true,
    false,
  ])
  expect(describeFailure(classified[0])).toBe(
    'Capture instable sur a-guild-fr-360.png : deux captures du même commit diffèrent de 120 pixels (écart avec la référence : 900).',
  )
  expect(describeFailure(classified[2])).toBe(
    'a-boot-fr-820.png: 40 differing pixels',
  )
})

test('recaptures only stable mismatches and records fresh reference differences', async () => {
  const recapture = vi.fn()
  const compare = vi.fn(async (file) => (file === 'matching.png' ? 0 : 800))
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
