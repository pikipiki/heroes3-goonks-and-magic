import { expect, it } from 'vitest'
import {
  knownFailures,
  mapStartProblems,
} from '../../work/browser-tests/native-map-starts.mjs'

const reviewedFailures = ['MAPS/S_thelandofmagic_a', 'MAPS/XL_warzone_a']
const maps = [{ id: 'open' }, { id: 'broken' }]
const failure = { id: 'broken', message: 'left with 1\nnoise\nbad terrain' }

it('accepts only a map already known to fail', (): void => {
  expect(mapStartProblems(maps, [failure], ['broken'])).toEqual([])
  expect(mapStartProblems(maps, [failure], [])).toEqual([
    'broken does not start: left with 1 / bad terrain',
  ])
})

it('requires a repaired or removed map to leave the list', (): void => {
  expect(mapStartProblems(maps, [], ['broken', 'absent'])).toEqual([
    'broken starts now: remove it from the known failures',
    'absent left the catalogue: remove it from the known failures',
  ])
})

it('never lists more known failures than the reviewed ones', (): void => {
  expect(reviewedFailures).toEqual(expect.arrayContaining(knownFailures))
})
