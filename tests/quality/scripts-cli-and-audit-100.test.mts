import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

import type { CreatureAudit } from './scripts-cli-and-audit-100.test.types.mts'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs: string[] = []
const originalArgv = process.argv
const originalCwd = process.cwd()

function makeTempDir(prefix: string): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function buildArchive(name: string, text: string): Buffer {
  const data = Buffer.from(text, 'latin1')
  const header = Buffer.alloc(124)

  header.write('LOD\0', 0, 'latin1')
  header.writeUInt32LE(1, 8)
  header.write(name, 92, 16, 'latin1')
  header.writeUInt32LE(124, 108)
  header.writeUInt32LE(data.length, 112)

  return Buffer.concat([header, data])
}

function makeMinimalReport(): object {
  return {
    reference: {
      tumMetadata: { mod_version: '3.5' },
      wogPortVersion: '0.4.167',
      release: '0.4.313',
    },
    summary: {
      sourceScripts: 1,
      triggerDeclarations: 1,
      postTriggerDeclarations: 0,
      initializationSections: 0,
      eventStatuses: { partial: 1 },
      sourceReplacers: 1,
      acceptedOfflineReplacers: 1,
      sourceCreatures: 1,
      creatureConfigs: 1,
      creaturePropertyRules: 1,
      resolvedCreatureConfigs: 1,
      globalConfigs: 0,
      globalConfigRules: 0,
      sourcePlugins: 0,
      experienceRules: 0,
      xpStatuses: {},
      artifacts: 0,
      activeArtifacts: 0,
      artifactPropertyRules: 0,
      banks: 0,
      registeredBanks: 0,
      dwellings: 0,
      registeredDwellings: 0,
    },
    nativeMechanisms: [],
    banks: [{ sourceId: 1, name: null, nativeDefinitions: [] }],
    backlog: [],
    events: [
      {
        id: 'ev1',
        source: {
          file: 'a.erm',
          line: 1,
          endLine: 2,
          trigger: null,
          codeSha256: 'abc',
        },
        status: 'partial',
        bindings: [],
      },
    ],
    scripts: [],
  }
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  process.chdir(originalCwd)
  vi.resetModules()
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.doUnmock('esbuild')
  vi.doUnmock('../../scripts/era-bridge/amethyst.mjs')
  vi.doUnmock('../../scripts/era-bridge/compatibility/inventory.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('covers check-ui-components CLI in staged violation and clean working-tree modes', async () => {
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const scriptPath = path.resolve(repoRoot, 'scripts/check-ui-components.mjs')

  vi.resetModules()
  vi.doMock('node:child_process', () => ({
    execFileSync: (_cmd: string, args: string[]) => {
      if (args[0] === 'diff') return 'web/bad.mjs\0web/bad.css\0'

      if (args[1] === ':web/bad.mjs') return 'el.innerHTML="<button>x</button>"'

      return '.x{color:red !important}'
    },
  }))
  process.argv = [
    required(originalArgv[0], 'runtime path'),
    scriptPath,
    '--staged',
  ]
  await import('../../scripts/check-ui-components.mjs')

  expect(process.exitCode).toBe(1)
  expect(errSpy).toHaveBeenCalledTimes(2)

  process.exitCode = undefined

  const tmp = makeTempDir('goonk-ui-check-')

  nodeFs.mkdirSync(path.join(tmp, 'web'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'web/ok.mjs'), 'export const val = 1\n')
  process.chdir(tmp)
  vi.resetModules()
  vi.doMock('node:child_process', () => ({
    execFileSync: () => 'web/ok.mjs\0',
  }))
  process.argv = [required(originalArgv[0], 'runtime path'), scriptPath]
  await import('../../scripts/check-ui-components.mjs')

  expect(process.exitCode).toBeUndefined()
  expect(logSpy).toHaveBeenCalledTimes(1)
})

it('covers era-bridge audit error fallbacks without diagnostics or code', async () => {
  const dir = makeTempDir('goonk-audit-err-')

  nodeFs.mkdirSync(path.join(dir, 'Data/Creatures'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Data/s'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Data/artifacts'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Lang'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(dir, 'mod.json'),
    JSON.stringify({ mod_version: '1.0' }),
  )

  const traitRow = [
    'Test',
    'Tests',
    0,
    0,
    0,
    0,
    0,
    0,
    100,
    100,
    100,
    5,
    0,
    10,
    5,
    5,
    5,
    1,
    2,
    0,
    0,
    1,
    2,
  ].join('\t')

  nodeFs.writeFileSync(
    path.join(dir, 'Data/AmeCre.pac'),
    buildArchive('Crtraits.txt', `h\n${traitRow}`),
  )
  nodeFs.writeFileSync(path.join(dir, 'Data/Creatures/1.cfg'), 'Town=0\n')
  nodeFs.writeFileSync(path.join(dir, 'Data/Creatures/2.cfg'), 'Town=0\n')
  nodeFs.writeFileSync(
    path.join(dir, 'Lang/TUM_CreatureBanks.json'),
    JSON.stringify({ RMG: { objectGeneration: { 16: {} } } }),
  )

  let callCount = 0

  vi.resetModules()
  vi.doMock('../../scripts/era-bridge/amethyst.mjs', () => ({
    compileAmethystCreature: () => {
      callCount += 1

      if (callCount === 1) {
        const coded: NodeJS.ErrnoException = new Error('coded failure')

        coded.code = 'CUSTOM_ERR'

        throw coded
      }

      throw new Error('plain failure')
    },
  }))

  const { auditTum } = await import('../../scripts/era-bridge/audit.mjs')
  const report: CreatureAudit = auditTum(dir)

  if (report.creatures[0]?.diagnostics?.[0] === undefined) {
    throw new Error('Missing first creature diagnostic')
  }

  expect(report.creatures[0].diagnostics[0].code).toBe('CUSTOM_ERR')

  if (report.creatures[1]?.diagnostics?.[0] === undefined) {
    throw new Error('Missing second creature diagnostic')
  }

  expect(report.creatures[1].diagnostics[0].code).toBe('INVALID_SOURCE')
})

it('covers compatibility build CLI write, check pass, stale and missing file errors', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-compat-cli-')
  const scriptPath = path.resolve(
    repoRoot,
    'scripts/era-bridge/compatibility/build.mjs',
  )
  const report = makeMinimalReport()

  process.chdir(tmp)

  const runCli = async (extraArgs: string[]) => {
    vi.resetModules()
    vi.doMock('../../scripts/era-bridge/compatibility/inventory.mjs', () => ({
      buildCompatibilityInventory: () => report,
    }))
    process.argv = [
      required(originalArgv[0], 'runtime path'),
      scriptPath,
      ...extraArgs,
    ]
    await import('../../scripts/era-bridge/compatibility/build.mjs')
  }

  await runCli(['--source', tmp])

  expect(logSpy).toHaveBeenCalled()
  expect(nodeFs.existsSync(path.join(tmp, 'docs/era-compatibility.md'))).toBe(
    true,
  )

  await runCli(['--source', tmp, '--check'])

  nodeFs.writeFileSync(path.join(tmp, 'docs/era-compatibility.md'), 'stale')

  await expect(runCli(['--source', tmp, '--check'])).rejects.toThrow(
    /Stale compatibility inventory/,
  )

  nodeFs.rmSync(path.join(tmp, 'docs/era-compatibility.md'))

  await expect(runCli(['--source', tmp, '--check'])).rejects.toThrow(
    /Stale compatibility inventory/,
  )
})

it('covers build-ui export and both CLI entrypoint path formats', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-build-ui-')

  nodeFs.mkdirSync(path.join(tmp, 'src/utils'), { recursive: true })
  nodeFs.mkdirSync(path.join(tmp, 'web/ui'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(tmp, 'src/utils/radar-runtime.mts'),
    'export const radar = 1\n',
  )
  nodeFs.writeFileSync(
    path.join(tmp, 'src/main.tsx'),
    'export const runtime = 1\n',
  )
  nodeFs.mkdirSync(path.join(tmp, 'src/browser/engine'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(tmp, 'src/browser/engine/schema-runtime.d.mts'),
    'export const schema = 1\n',
  )
  process.chdir(tmp)

  const runImport = async (arg1: string) => {
    vi.resetModules()
    process.argv = [required(originalArgv[0], 'runtime path'), arg1]

    return import('../../scripts/build-ui.mts')
  }

  const mod = await runImport('other-script.mjs')

  await mod.buildUI()

  expect(
    nodeFs.readFileSync(path.join(tmp, 'web/ui/tokens.css'), 'utf8'),
  ).toContain(':root{')

  await runImport('/tmp/build-ui.mjs')
  await runImport('scripts/build-ui.mjs')

  expect(logSpy).toHaveBeenCalledWith(
    'MUI runtime:',
    expect.any(Number),
    'bytes',
  )
})
