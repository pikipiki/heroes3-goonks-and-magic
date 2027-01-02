import { createHash } from 'node:crypto'

export const PLANNER = 'tests/quality/visual/planner.mts'
const PLANNER_DIGEST =
  '6600dca0661c804a8fbecb9860792a3a050825deeb249d9e60af5006e324c476'
const PLANNER_IMPORTS =
  "import {readCaptureRecord,readDependencies} from './queue-schema.mts'\n"
export const INSPECTION = 'tests/quality/visual/inspect.mts'
const ACTIVE_INSPECTION =
  '503a839b014d73ab87eb2aac4c180df46802e57d784a449de2087175eb7ef6ee'
const PREVIOUS_INSPECTION =
  '8ca2e7810f1bf8ac7ab58cff4a6c6818e80db7802f13108daa345e380bc561d0'
const IMPACT_IMPORT = "import { readImpactReport } from './queue-schema.mts'"
const REQUIRED_IMPORT =
  "import { required } from '../../../src/browser/required-value.mts'\n"

function withImpactReport(source: string): string {
  const active = source
    .replace(
      "import { readQueue } from './queue-store.mts'",
      IMPACT_IMPORT +
        "\nimport { queuePath, readQueue } from './queue-store.mts'",
    )
    .replace(
      'const queue = readQueue(runDir)\n  const keys',
      'const queue = readImpactReport(queuePath(runDir))\n  const keys',
    )

  return active
}

export function inspectionOriginal(target: string, source: string): string {
  if (target !== INSPECTION) {
    return source
  }

  const normalized = source.replace("'./planner.mts'", "'./planner.mjs'")
  const digest = createHash('sha256').update(normalized).digest('hex')

  return digest === PREVIOUS_INSPECTION ? withImpactReport(normalized) : source
}

export function inspectionLayout(source: string): string {
  const normalized = source.replace("'./planner.mts'", "'./planner.mjs'")
  const digest = createHash('sha256').update(normalized).digest('hex')
  if (digest !== ACTIVE_INSPECTION && digest !== PREVIOUS_INSPECTION) {
    return source
  }

  const active = withImpactReport(source)
  const checked = active
    .replace(
      IMPACT_IMPORT,
      REQUIRED_IMPORT +
        "import {inspectionQueue, readDependencies,readImpactReport} from './queue-schema.mts'",
    )
    .replace(
      "JSON.parse(readFileSync(mapFile, 'utf8'))",
      'readDependencies(mapFile)',
    )
    .replace(
      'const queue = readQueue(runDir)',
      'const queue = inspectionQueue(readQueue(runDir))',
    )
    .replace(
      'job.suite, result.image',
      "required(job.suite,'suite'), result.image",
    )

  return checked
}

export function plannerLayout(source: string): string {
  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== PLANNER_DIGEST) {
    return source
  }

  const imports = source
    .replace('  readFileSync,\n', '')
    .replace(
      'function variantsPerScreen(',
      REQUIRED_IMPORT + PLANNER_IMPORTS + 'function variantsPerScreen(',
    )
  const records = imports.replace(
    "JSON.parse(readFileSync(join(directory, file), 'utf8'))",
    'readCaptureRecord(join(directory,file))',
  )
  const loaded = records.replace(
    "JSON.parse(readFileSync(file, 'utf8'))",
    'readDependencies(file)',
  )
  const suite = loaded.replace(
    "variantsPerScreen(suite, rest.join('/'))",
    "variantsPerScreen(required(suite,'suite'),rest.join('/'))",
  )

  return suite.replace(
    'if (!map) {\n    return everyScreen(',
    'if (!map || mapSha === null) {\n    return everyScreen(',
  )
}
