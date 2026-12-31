import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildCranim,
  buildCrtraits,
  buildIndexedDef,
  buildLodArchive,
  createNoopSharpMock,
  writeJsonFile,
  writeTextFile,
} from './scripts-tum-fixtures.mts'

import type { PhoenixOptions } from './scripts-import-tum.types.mts'

const validPhoenixCfg = [
  'Flags=16539',
  'Level=6',
  'Town=8',
  'Fearless=1',
  'ImposedSpell1Number=29',
  'ImposedSpell1Level=3',
  'ImposedSpell2Number=55',
  'ImposedSpell2Level=0',
  'RegenerationHitPoints=50',
  'RegenerationChance=100',
  'rebirth chance=0.5',
  'rebirth fraction=0.5',
  'rebirth sure=0.2',
].join('\n')

function seedPhoenixTum(tumDir: string, opts: PhoenixOptions): void {
  const xpBon =
    opts.xpBon ??
    'Mon\tB\tMod\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n252\tA\t+\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n252\tw\tR\t0\t0\t0\t0\t0\t0\t0\t0\t0\t0\t1'
  const pac = buildLodArchive([
    { name: 'Crtraits.txt', bytes: buildCrtraits(253) },
    { name: 'cranim.txt', bytes: buildCranim(253) },
    { name: 'crexpbon.txt', bytes: xpBon },
    {
      name: 'crexpmod.txt',
      bytes: opts.xpMod ?? '252\t1\t0.75\t100000\t20\t10000',
    },
    { name: 'cr252.def', bytes: Buffer.from('def') },
    { name: 'AVWCR252.DEF', bytes: Buffer.from('avw') },
    { name: 'AVWCR252.msk', bytes: Buffer.from('msk') },
    { name: 'cprsmall.def', bytes: buildIndexedDef(255, 254, 'CPrS252X.pcx') },
    { name: 'twcrport.def', bytes: buildIndexedDef(255, 254, 'CPrL252X.pcx') },
  ])

  nodeFs.mkdirSync(path.join(tumDir, 'Data/Creatures'), { recursive: true })
  nodeFs.writeFileSync(path.join(tumDir, 'Data/AmeCre.pac'), pac)
  writeTextFile(
    path.join(tumDir, 'Data/Creatures/252.cfg'),
    opts.cfg ?? validPhoenixCfg,
  )
  writeJsonFile(path.join(tumDir, 'Lang/TUM_Creatures.json'), {
    era: {
      monsters: {
        252: {
          name: opts.name ?? {
            singular: 'Divine Phoenix',
            plural: 'Divine Phoenixes',
          },
        },
      },
    },
  })
}

function seedPhoenixRepo(baseDir: string, opts: PhoenixOptions): void {
  writeJsonFile(
    path.join(baseDir, 'work/vcmi-wasm/config/spells/spells.json'),
    {
      fireShield: { index: 26 },
    },
  )
  writeTextFile(
    path.join(baseDir, 'work/vcmi-wasm/config/spells/ignore.txt'),
    'x',
  )
  writeTextFile(
    path.join(
      baseDir,
      'mod/wake-of-gods/Mods/stackExperience/Content/data/crexpbon.txt',
    ),
    'Mon\tB\tMod\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n',
  )
  writeJsonFile(
    path.join(
      baseDir,
      'mod/wake-of-gods/Mods/level8Units/content/config/creatures/sacredPhoenix.json',
    ),
    { sacredPhoenix: { graphics: {}, sound: { attack: 'a.wav' } } },
  )
  writeJsonFile(
    path.join(
      baseDir,
      'mod/third-upgrades/content/config/town-screen/conflux/factions.json',
    ),
    {
      'core:conflux': {
        town: {
          creatures: [[], [], [], [], [], [], ['sacredPhoenix']],
          hallSlots: [[], [], [], [], [[], [], []]],
          structures: { dwellingUp2Lvl7: { id: 1 } },
        },
      },
    },
  )
  writeJsonFile(
    path.join(baseDir, 'mod/tum-era/content/config/era-bridge-runtime.json'),
    { schemaVersion: 1, creatures: {} },
  )
  writeJsonFile(
    path.join(baseDir, 'mod/tum-era/mod.json'),
    opts.modJson ?? { name: 'TUM' },
  )
}

async function runPhoenixImport(
  tempDirs: string[],
  opts: PhoenixOptions = {},
  useDefaultTum = false,
): Promise<string> {
  vi.resetModules()

  const parent = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-phx-'))

  tempDirs.push(parent)

  const workDir = path.join(parent, 'repo')
  const tumDir = useDefaultTum
    ? path.join(parent, 'Third-Upgrade-Mod-Full')
    : path.join(workDir, 'tum')

  nodeFs.mkdirSync(workDir, { recursive: true })
  seedPhoenixTum(tumDir, opts)
  seedPhoenixRepo(workDir, opts)

  if (opts.existingExperience) {
    writeJsonFile(
      path.join(
        workDir,
        'mod/tum-era/content/config/era-bridge-experience.json',
      ),
      { schemaVersion: 1, creatures: {} },
    )
  }

  const writtenImages: string[] = []
  const fakeSharp = createNoopSharpMock(writtenImages)

  process.chdir(workDir)
  process.argv = useDefaultTum ? ['node', 'script'] : ['node', 'script', tumDir]
  vi.doMock('node:module', () => ({
    createRequire: () => (modName: string) =>
      modName === 'sharp'
        ? fakeSharp
        : { parse: (txt: string): unknown => JSON.parse(txt) },
  }))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await import('../../scripts/import-divine-phoenix.mjs')

  return workDir
}

describe('scripts/import-divine-phoenix.mjs coverage', () => {
  const originalCwd = process.cwd()
  const originalArgv = [...process.argv]
  const tempDirs: string[] = []

  afterEach(() => {
    process.chdir(originalCwd)
    process.argv = [...originalArgv]
    vi.doUnmock('node:module')
    vi.restoreAllMocks()
    vi.resetModules()

    while (tempDirs.length > 0) {
      nodeFs.rmSync(required(tempDirs.pop(), 'temporary directory'), {
        recursive: true,
        force: true,
      })
    }
  })

  it('imports Divine Phoenix with explicit and default source paths', async () => {
    const firstDir = await runPhoenixImport(tempDirs, {})

    expect(
      nodeFs.existsSync(
        path.join(firstDir, 'mod/tum-era/content/config/divine-phoenix.json'),
      ),
    ).toBe(true)

    const secondDir = await runPhoenixImport(
      tempDirs,
      {
        xpMod: '-7\t1\t0.75\t90000\t15\t9000',
        existingExperience: true,
        modJson: {
          creatures: ['config/divine-phoenix.json'],
          factions: ['config/conflux.json'],
        },
      },
      true,
    )

    expect(
      nodeFs.existsSync(
        path.join(secondDir, 'mod/tum-era/content/config/conflux.json'),
      ),
    ).toBe(true)
  })

  it('rejects invalid cfg, experience, names and progression rows', async () => {
    await expect(
      runPhoenixImport(tempDirs, { cfg: 'Flags=1\n' }),
    ).rejects.toThrow(/Unsupported Divine Phoenix/)
    await expect(
      runPhoenixImport(tempDirs, {
        xpBon: '252\tw\tS\t0\t0\t0\t0\t0\t0\t0\t0\t0\t0\t1',
      }),
    ).rejects.toThrow(/unresolved-id/)
    await expect(
      runPhoenixImport(tempDirs, { name: { singular: '' } }),
    ).rejects.toThrow(/Missing original Phoenix names/)
    await expect(
      runPhoenixImport(tempDirs, { xpMod: '999\t1\t1' }),
    ).rejects.toThrow(/Missing original Divine Phoenix experience profile/)
    await expect(
      runPhoenixImport(tempDirs, { xpMod: '252\t2\t0.75\t10\t20\t5' }),
    ).rejects.toThrow(/Unsupported original experience progression/)
  })
})
