import assert from 'node:assert/strict'
import { availableParallelism } from 'node:os'
import {
  knownFailures,
  mapStartProblems,
  startEveryMap,
} from './native-map-starts.mjs'

const fewestMaps = 280
const { maps, failures } = await startEveryMap(
  process.env.GOONK_MATCH_SERVER,
  availableParallelism(),
)
assert.ok(maps.length >= fewestMaps, `Only ${maps.length} maps were listed`)
const problems = mapStartProblems(maps, failures)
assert.equal(problems.length, 0, problems.join('\n'))
console.log(
  `PASS ${maps.length - failures.length} hosted maps start, ${knownFailures.length} known failures remain`,
)
