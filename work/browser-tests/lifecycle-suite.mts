import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runWithBrowserRetry } from './retry-browser-crash.mjs'

import type { LifecycleJourney } from './lifecycle-suite.types.mts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const port = process.env.LIFECYCLE_PORT ?? '8971'
const engines = ['chromium', 'webkit']
process.chdir(root)

const journeys: LifecycleJourney[] = [
  ['shell-accessibility'],
  ['battle-view-labels'],
  ['loading-artwork'],
  ['media-viewer-lifecycle'],
  ['material-menu-lifecycle'],
  ['material-dialog-adoption'],
  ['material-dialog-select'],
  ['modal-boundary'],
  ['select-upward'],
  ['hero-exchange-lifecycle'],
  ...engines.map<LifecycleJourney>((engine) => [
    'native-dialog-interop',
    [],
    { TEST_BROWSER: engine },
  ]),
]

const part = process.env.LIFECYCLE_PART
const firstPart = part === 'lifecycle-1'
const candidates = part
  ? journeys.slice(firstPart ? 0 : 5, firstPart ? 5 : undefined)
  : journeys
const requested = process.env.LIFECYCLE_JOURNEYS?.split(',')
const available = new Set(candidates.map(([journey]) => journey))
if (requested?.some((journey) => !available.has(journey))) {
  throw new Error(
    `Invalid lifecycle journey selection: ${requested.join(', ')}`,
  )
}

const selected = requested
  ? candidates.filter(([journey]) => requested.includes(journey))
  : candidates

const output = await mkdtemp(join(tmpdir(), 'goonk-lifecycle-'))
const server = spawn(
  process.execPath,
  ['work/browser-tests/static-server.mjs'],
  {
    env: { ...process.env, PORT: port, GOONK_TEST_SITE_ROOT: root },
    stdio: ['ignore', 'pipe', 'inherit'],
  },
)
const failures = []
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw new Error(`The test server could not use port ${port}`)
    }),
  ])
  process.env.GOONK_TEST_ORIGIN = `http://127.0.0.1:${port}`
  process.env.REVIEW_OUTPUT = output
  for (const [journey, args = [], settings = {}] of selected) {
    console.log(`Running ${journey}`)
    Object.assign(process.env, settings)
    const script = `work/browser-tests/${journey}-e2e.mjs`
    const journeyArgs =
      journey === 'hero-exchange-lifecycle' ? [root, root, output] : args
    if (runWithBrowserRetry(script, journeyArgs) !== 0) failures.push(journey)
  }
} finally {
  server.kill()
  await rm(output, { recursive: true, force: true })
}
if (failures.length)
  throw new Error(`Failed lifecycle journeys: ${failures.join(', ')}`)
console.log(`PASS ${selected.length} lifecycle journeys`)
