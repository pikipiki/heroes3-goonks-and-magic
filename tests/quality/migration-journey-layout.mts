import { createHash } from 'node:crypto'

import { STORAGE_TEST, STORY_REPLAY } from './migration-test-sections.mts'

export const JOURNEY_FIXTURE = 'tests/quality/player-journeys-fixtures.mts'
const JOURNEY_TITLES = 'tests/quality/player-journey-titles.mts'
const INITIAL =
  '0451121f038ad366129694fcc421967f934a1a07fe044bf698e2eb686496280d'
const EXTRACTED =
  '06c53fcdf5089869de24f5c484f22f2ffb6feff4ca94e24d9a127d022c0206ac'
const HELPERS = new Map([
  [
    STORY_REPLAY,
    {
      file: 'tests/quality/native-fixtures/storybook-evidence.mts',
      digest:
        '87cc5aed63336d04106ed95b9faf61d8e35f11c6966a1bcbc86358e997653674',
    },
  ],
  [JOURNEY_FIXTURE, { file: JOURNEY_TITLES, digest: EXTRACTED }],
  [
    STORAGE_TEST,
    {
      file: 'tests/quality/runtime-persistence-fixture.mts',
      digest:
        '91ddeebbcacef02751d4588481c93e7196d84acc0d75ba36be8710d73e2cb7d0',
    },
  ],
])
const GUARDS = [
  "import {required} from '../../src/browser/required-value.mts'",
  "import {z} from 'zod'",
  'const PACKAGE_SCHEMA=z.object({scripts:z.record(z.string(),z.string()).optional()})',
  'export {activeTestTitles}',
  'export const states',
].join('\n')

export function readFixtureHelper(
  destination: string,
  added: ReadonlyMap<string, string>,
  read: (path: string) => string,
): string | undefined {
  const contract = HELPERS.get(destination)
  if (!contract || added.get(contract.file) !== 'A') {
    return undefined
  }

  return read(contract.file)
}

export function intactFixtureHelper(
  destination: string,
  helper: string | undefined,
): boolean {
  const contract = HELPERS.get(destination)
  if (!contract) {
    return true
  }

  return (
    helper !== undefined &&
    createHash('sha256').update(helper).digest('hex') === contract.digest
  )
}

export function journeyFixtureLayout(source: string, target: string): string {
  if (target !== JOURNEY_FIXTURE) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== INITIAL) {
    return source
  }

  const first = source.indexOf('function calleeNames(')
  const last = source.indexOf('function gameModules(')
  const extracted = source.slice(0, first) + source.slice(last)
  const imports = extracted
    .replace(
      "import { parse } from '@typescript-eslint/parser'",
      "import {activeTestTitles} from './player-journey-titles.mts'",
    )
    .replace(
      "const inactive = new Set(['skip', 'todo', 'fails', 'skipIf', 'runIf'])",
      '',
    )
    .replace('export const states', GUARDS)
  const scripts = imports
    .replace("?.[1].split(' ')", "?.[1]?.split(' ')")
    .replace(
      "JSON.parse(read(join(folder, 'package.json')))",
      "PACKAGE_SCHEMA.parse(JSON.parse(read(join(folder, 'package.json'))))",
    )
    .replace('options.trim()', "required(options, 'vitest options').trim()")
    .replace(
      '=> packageScript(read, folder, name)',
      "=> packageScript(read, folder, required(name,'script name'))",
    )
    .replace('journeys.has(name)', "journeys.has(required(name,'journey'))")
  const checked = scripts
    .replace('return texts.get(path)', 'return required(texts.get(path),path)')
    .replace(
      'return titles.get(file)',
      'return required(titles.get(file),file)',
    )
    .replace('          name,\n', "          required(name,'job name'),\n")
    .replace('answers[0].length', "required(answers[0],'state reason').length")

  return checked
}
