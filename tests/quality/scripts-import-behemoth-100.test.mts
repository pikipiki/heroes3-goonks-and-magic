import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildCranim,
  buildCrtraits,
  buildIndexedDef,
  buildLodArchive,
  buildSndArchive,
  createNoopSharpMock,
  writeJsonFile,
  writeTextFile,
} from './scripts-tum-fixtures.mts'

import type { BehemothOptions } from './scripts-import-tum.types.mts'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

const validBehemothCfg = [
  'ReduceTargetDefense=95',
  'Flags=147',
  'Level=6',
  'Town=6',
  'Resistance effect=6',
  'DeathBlow=50',
  'Fear=1',
  'Fearless=1',
].join('\n')

function seedBehemothProject(projectDir: string): void {
  nodeFs.mkdirSync(projectDir, { recursive: true })
  nodeFs.symlinkSync(
    path.join(repoRoot, 'scripts'),
    path.join(projectDir, 'scripts'),
  )
  writeJsonFile(
    path.join(projectDir, 'work/vcmi-wasm/config/spells/spells.json'),
    {
      spell26: { index: 26 },
      spell17: { index: 17 },
      spell19: { index: 19 },
      spell57: { index: 57 },
    },
  )
  writeTextFile(
    path.join(projectDir, 'work/vcmi-wasm/config/spells/ignore.txt'),
    'x',
  )
  writeTextFile(
    path.join(
      projectDir,
      'mod/wake-of-gods/Mods/stackExperience/Content/data/crexpbon.txt',
    ),
    'Mon\tB\tMod\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n',
  )
  writeJsonFile(
    path.join(
      projectDir,
      'mod/wake-of-gods/Mods/level8Units/content/config/creatures/ghostBehemoth.json',
    ),
    { ghostBehemoth: { graphics: {} } },
  )
  writeJsonFile(
    path.join(
      projectDir,
      'mod/third-upgrades/content/config/town-screen/stronghold/factions.json',
    ),
    {
      'core:stronghold': {
        town: {
          creatures: [[], [], [], [], [], [], ['ghostBehemoth']],
          hallSlots: [[], [], [], [], [[], [], []]],
          structures: { dwellingUp2Lvl7: { id: 1 } },
        },
      },
    },
  )
}

function seedBehemothTum(tumDir: string, opts: BehemothOptions): void {
  const xpBon =
    opts.xpBon ??
    'Mon\tB\tMod\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n238\tA\t+\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\n238\tw\tR\t0\t0\t0\t0\t0\t0\t0\t0\t0\t0\t1'
  const pac = buildLodArchive([
    { name: 'Crtraits.txt', bytes: buildCrtraits(239) },
    { name: 'cranim.txt', bytes: buildCranim(239) },
    { name: 'crexpbon.txt', bytes: xpBon },
    { name: 'cr238.def', bytes: Buffer.from('def') },
    { name: 'AVWCR238.DEF', bytes: Buffer.from('avw') },
    { name: 'AVWCR238.msk', bytes: Buffer.from('msk') },
    { name: 'cprsmall.def', bytes: buildIndexedDef(241, 240, 'CPrS238X.pcx') },
    { name: 'twcrport.def', bytes: buildIndexedDef(241, 240, 'CPrL238X.pcx') },
  ])

  nodeFs.mkdirSync(path.join(tumDir, 'Data/Creatures'), { recursive: true })
  nodeFs.writeFileSync(path.join(tumDir, 'Data/AmeCre.pac'), pac)
  writeTextFile(
    path.join(tumDir, 'Data/Creatures/238.cfg'),
    opts.cfg ?? validBehemothCfg,
  )

  const suffixes = ['ATTK', 'DFND', 'KILL', 'MOVE', 'SHOT', 'WNCE']
  const defaultSnd = buildSndArchive(
    suffixes.map((sfx) => ({
      name: `S238${sfx}`,
      bytes: Buffer.from('RIFFdata'),
    })),
  )

  nodeFs.writeFileSync(
    path.join(tumDir, 'Data/AmeCre.snd'),
    opts.snd ?? defaultSnd,
  )
  writeTextFile(
    path.join(tumDir, 'Data/towns/6.cfg'),
    opts.townCfg ?? 'BuildingCost0077="15 0 15 0 25 0 20000"\n',
  )
}

async function runBehemothImport(
  tempDirs: string[],
  opts: BehemothOptions = {},
  customArgv?: string[],
): Promise<string> {
  vi.resetModules()

  const base = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-beh-'))

  tempDirs.push(base)

  const projectDir = path.join(base, 'proj')
  const tumDir = path.join(base, 'tum')
  const outDir = path.join(base, 'out')

  if (!customArgv) {
    seedBehemothProject(projectDir)
    seedBehemothTum(tumDir, opts)
  }

  const writtenImages: string[] = []
  const fakeSharp = createNoopSharpMock(writtenImages)

  process.argv = customArgv ?? ['node', 'script', projectDir, tumDir, outDir]
  vi.doMock('node:module', () => ({
    createRequire: () => (modName: string) =>
      modName === 'sharp'
        ? fakeSharp
        : { parse: (txt: string): unknown => JSON.parse(txt) },
  }))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await import('../../scripts/import-ancestral-behemoth.mjs')

  return outDir
}

describe('scripts/import-ancestral-behemoth.mjs coverage', () => {
  const originalArgv = [...process.argv]
  const originalEnv = process.env.TUM_NATIVE_DEATH_BLOW
  const tempDirs: string[] = []

  afterEach(() => {
    process.argv = [...originalArgv]

    if (originalEnv === undefined) {
      delete process.env.TUM_NATIVE_DEATH_BLOW
    } else {
      process.env.TUM_NATIVE_DEATH_BLOW = originalEnv
    }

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

  it('generates quarantined Ancestral Behemoth candidate files', async () => {
    process.env.TUM_NATIVE_DEATH_BLOW = 'source-deathblow-crt-v1'

    const outDir = await runBehemothImport(tempDirs, {})

    expect(
      nodeFs.existsSync(path.join(outDir, 'death-blow-runtime-binding.json')),
    ).toBe(true)
    expect(
      nodeFs.existsSync(
        path.join(outDir, 'ancestral-behemoth-import-report.json'),
      ),
    ).toBe(true)
  })

  it('enforces usage, cfg, experience, SND archive and building cost guards', async () => {
    process.env.TUM_NATIVE_DEATH_BLOW = 'source-deathblow-crt-v1'

    await expect(
      runBehemothImport(tempDirs, {}, ['node', 'script']),
    ).rejects.toThrow(/Usage:/)
    await expect(
      runBehemothImport(tempDirs, { cfg: 'Flags=1\n' }),
    ).rejects.toThrow(/Changed238/)
    await expect(
      runBehemothImport(tempDirs, {
        xpBon: '238\tw\tS\t0\t0\t0\t0\t0\t0\t0\t0\t0\t0\t1',
      }),
    ).rejects.toThrow(/238 XP mapping incomplete/)

    const truncSnd = Buffer.alloc(4)

    truncSnd.writeUInt32LE(5, 0)

    await expect(
      runBehemothImport(tempDirs, { snd: truncSnd }),
    ).rejects.toThrow(/Truncated SND/)
    await expect(
      runBehemothImport(tempDirs, {
        snd: buildSndArchive([
          { name: 'S238ATTK', bytes: Buffer.from('RIFF'), offset: 0 },
        ]),
      }),
    ).rejects.toThrow(/Invalid SND bounds/)
    await expect(
      runBehemothImport(tempDirs, {
        snd: buildSndArchive([
          { name: 'S238ATTK', bytes: Buffer.from('RIFF') },
          { name: 's238attk', bytes: Buffer.from('RIFF') },
        ]),
      }),
    ).rejects.toThrow(/Duplicate SND/)
    await expect(
      runBehemothImport(tempDirs, {
        snd: buildSndArchive([
          { name: 'S238ATTK', bytes: Buffer.from('NOPE') },
        ]),
      }),
    ).rejects.toThrow(/Missing original sound/)
    await expect(
      runBehemothImport(tempDirs, { townCfg: 'BuildingCost0077="1 2 3"\n' }),
    ).rejects.toThrow(/Changed238buildingcost/)
  })
})
