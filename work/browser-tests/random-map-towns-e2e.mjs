import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { installGame, serverEnvironment } from './native-match-server.mjs'

const program = process.env.GOONK_MATCH_SERVER
const mapStart = 'GOONK_RANDOM_MAP '
const players = 2
const outputLimit = 1 << 28
const sweepPatience = 300_000
const sweeps = [
  { template: '', maps: 200 },
  { template: 'vcmi:4SM0g', maps: 200 },
  { template: 'vcmi:Golems Aplenty', maps: 100 },
]

function drawMaps(folder, { template, maps }) {
  const { status, signal, stdout, stderr } = spawnSync(
    program,
    ['--verify-random-maps', String(maps), '--random-map-template', template],
    {
      env: serverEnvironment(folder, ''),
      maxBuffer: outputLimit,
      encoding: 'utf8',
      timeout: sweepPatience,
      killSignal: 'SIGKILL',
    },
  )
  const drawn = stdout
    .split('\n')
    .filter((line) => line.startsWith(mapStart))
    .map((line) => JSON.parse(line.slice(mapStart.length)))
  const label = template || 'any template'
  assert.equal(
    status,
    0,
    `${label}: ${signal} after ${drawn.length} maps ${stderr.slice(-1000)}`,
  )
  assert.equal(drawn.length, maps, `${label}: every map is drawn`)
  return drawn
}

function checkMaps(drawn) {
  const homeless = drawn.filter(
    ({ towns }) => towns?.length !== players || towns.includes(''),
  )
  assert.deepEqual(homeless, [], 'Every player starts with a town')
  const unfinished = drawn.filter(({ finished }) => !finished)
  assert.deepEqual(unfinished, [], 'The progress reaches its end')
}

assert(program, 'GOONK_MATCH_SERVER names the native server')
const folder = mkdtempSync(path.join(tmpdir(), 'goonk-random-maps-'))
try {
  installGame(folder)
  for (const sweep of sweeps) checkMaps(drawMaps(folder, sweep))
  console.log('PASS each player of a random map starts with a town')
} finally {
  rmSync(folder, { recursive: true, force: true })
}
