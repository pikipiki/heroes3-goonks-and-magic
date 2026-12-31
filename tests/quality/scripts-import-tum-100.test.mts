import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildCrtraits,
  buildIndexedDef,
  buildLodArchive,
  writeJsonFile,
  writeTextFile,
} from './scripts-tum-fixtures.mts'

import type { ArchiveFixture } from './scripts-import-tum-100.test.types.mts'

function buildFormat1Data(): Buffer<ArrayBuffer> {
  const rowOffsets = Buffer.alloc(4)

  rowOffsets.writeUInt32LE(4, 0)

  return Buffer.concat([rowOffsets, Buffer.from([255, 0, 10, 2, 0])])
}

function buildFormat2Data(): Buffer<ArrayBuffer> {
  const rowOffsets = Buffer.alloc(2)

  rowOffsets.writeUInt16LE(2, 0)

  return Buffer.concat([
    rowOffsets,
    Buffer.from([(7 << 5) | 0, 10, (0 << 5) | 0]),
  ])
}

function buildFormat3Data(): Buffer<ArrayBuffer> {
  const rowOffsets = Buffer.alloc(2)

  rowOffsets.writeUInt16LE(2, 0)

  return Buffer.concat([
    rowOffsets,
    Buffer.from([(7 << 5) | 0, 10, (2 << 5) | 0]),
  ])
}

function seedTumWorkspace(baseDir: string, opts: ArchiveFixture = {}): string {
  const sourcesDir = opts.sourcesDir ?? path.join(baseDir, 'sources')
  const eraDir = path.join(sourcesDir, 'Third-Upgrade-Mod-Full')
  const vcmiDir = path.join(sourcesDir, 'third-upgrades/third-upgrades')

  writeJsonFile(path.join(vcmiDir, 'mod.json'), { version: '1.0.0' })
  writeJsonFile(
    path.join(vcmiDir, 'content/config/town-screen/necropolis/factions.json'),
    {
      'core:necropolis': {
        town: {
          creatures: [[], [], [], [], [], [], ['bloodDragon']],
          hallSlots: [[], [], [], [], [[], [], []]],
          structures: { dwellingUp2Lvl7: { id: 1 } },
        },
      },
    },
  )
  writeJsonFile(
    path.join(
      baseDir,
      'mod/wake-of-gods/Mods/level8Units/content/config/creatures/bloodDragon.json',
    ),
    { bloodDragon: { abilities: {}, graphics: {} } },
  )

  const smallDef =
    opts.smallDef ??
    buildIndexedDef(225, 224, 'small.pcx', {
      format: 0,
      fullWidth: 2,
      fullHeight: 1,
      width: 3,
      height: 1,
      left: -1,
      top: 0,
      data: Buffer.from([0, 3, 10]),
    })
  const largeDef =
    opts.largeDef ??
    buildIndexedDef(225, 224, 'large.pcx', {
      format: 1,
      fullWidth: 2,
      fullHeight: 1,
      width: 2,
      height: 1,
      data: buildFormat1Data(),
    })
  const pacEntries = opts.pacEntries ?? [
    { name: 'Crtraits.txt', bytes: buildCrtraits(225), compress: true },
    { name: 'cr224.def', bytes: Buffer.from('def'), compress: true },
    { name: 'AVWCR224.DEF', bytes: Buffer.from('avw') },
    { name: 'AVWCR224.msk', bytes: Buffer.from('msk') },
    { name: 'cprsmall.def', bytes: smallDef },
    { name: 'twcrport.def', bytes: largeDef },
  ]

  nodeFs.mkdirSync(path.join(eraDir, 'Data/Creatures'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(eraDir, 'Data/AmeCre.pac'),
    buildLodArchive(pacEntries),
  )
  writeTextFile(
    path.join(eraDir, 'Data/Creatures/224.cfg'),
    'RegenerationHitPoints=50\nRegenerationChance=100\n',
  )

  return sourcesDir
}

async function runTumImport(
  tempDirs: string[],
  opts: ArchiveFixture = {},
  useDefaultSources = false,
): Promise<string> {
  vi.resetModules()

  const parent = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-tum-'))

  tempDirs.push(parent)

  const workDir = path.join(parent, 'repo')

  nodeFs.mkdirSync(workDir, { recursive: true })

  const sourcesDir = seedTumWorkspace(workDir, {
    ...opts,
    sourcesDir: useDefaultSources ? parent : undefined,
  })

  if (opts.preExistingTarget) {
    nodeFs.mkdirSync(path.join(workDir, 'mod/third-upgrades'), {
      recursive: true,
    })
  }

  const archivePath = path.join(
    sourcesDir,
    'Third-Upgrade-Mod-Full/Data/AmeCre.pac',
  )

  if (opts.archiveDirectory) {
    nodeFs.unlinkSync(archivePath)
    nodeFs.mkdirSync(archivePath)
  }

  if (opts.archiveTooLarge)
    nodeFs.truncateSync(archivePath, 256 * 1024 * 1024 + 1)

  const fakeSharp = () => ({
    png: () => ({ toBuffer: () => Buffer.from('PNG') }),
  })

  process.chdir(workDir)
  process.argv = useDefaultSources
    ? ['node', 'script']
    : ['node', 'script', sourcesDir]
  vi.doMock('node:module', () => ({
    createRequire: () => (modName: string) =>
      modName === 'sharp'
        ? fakeSharp
        : { parse: (txt: string): unknown => JSON.parse(txt) },
  }))
  vi.doMock('node:child_process', () => ({ execFileSync: () => 'deadbeef\n' }))

  if (!opts.checkRealDigest) {
    vi.doMock(
      '../../scripts/era-bridge/resources.mjs',
      async (importOriginal) => {
        const actual =
          await importOriginal<
            typeof import('../../scripts/era-bridge/resources.mjs')
          >()

        return {
          ...actual,
          readEraArchive(
            bytes: Buffer,
            options: Parameters<typeof actual.readEraArchive>[1],
          ): ReturnType<typeof actual.readEraArchive> {
            return {
              ...actual.readEraArchive(bytes, options),
              sha256:
                '452c833214b4c6df2a5e430bf4dd526ccd71792ede166ac2d77646516322731c',
            }
          },
        }
      },
    )
  }

  vi.doMock('../../scripts/normalize-tum.mjs', () => ({
    normalizeTum: () => {},
  }))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await import('../../scripts/import-tum.mjs')

  return workDir
}

const originalCwd = process.cwd()
const originalArgv = [...process.argv]
const tempDirs: string[] = []

afterEach(() => {
  process.chdir(originalCwd)
  process.argv = [...originalArgv]
  vi.doUnmock('node:module')
  vi.doUnmock('node:child_process')
  vi.doUnmock('../../scripts/normalize-tum.mjs')
  vi.doUnmock('../../scripts/era-bridge/resources.mjs')
  vi.restoreAllMocks()
  vi.resetModules()

  while (tempDirs.length > 0) {
    nodeFs.rmSync(required(tempDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

describe('scripts/import-tum.mjs coverage', () => {
  it('imports TUM across DEF formats 0, 1, 2 and 3', async () => {
    const dir1 = await runTumImport(tempDirs, {})

    expect(nodeFs.existsSync(path.join(dir1, 'TUM-UPSTREAM.json'))).toBe(true)

    const dir2 = await runTumImport(
      tempDirs,
      {
        smallDef: buildIndexedDef(225, 224, 'f2.pcx', {
          format: 2,
          fullWidth: 2,
          fullHeight: 1,
          width: 2,
          height: 1,
          data: buildFormat2Data(),
        }),
        largeDef: buildIndexedDef(225, 224, 'f3.pcx', {
          format: 3,
          fullWidth: 2,
          fullHeight: 1,
          width: 2,
          height: 1,
          data: buildFormat3Data(),
        }),
      },
      true,
    )

    expect(nodeFs.existsSync(path.join(dir2, 'mod/tum-era/mod.json'))).toBe(
      true,
    )
  })

  it('rejects unsuitable archive files before reading their content', async () => {
    await expect(
      runTumImport(tempDirs, { archiveDirectory: true }),
    ).rejects.toThrow('Invalid TUM archive file')
    await expect(
      runTumImport(tempDirs, { archiveTooLarge: true }),
    ).rejects.toThrow('Invalid TUM archive file')
  })

  it('rejects an archive that differs from the reviewed checksum', async () => {
    await expect(
      runTumImport(tempDirs, { checkRealDigest: true }),
    ).rejects.toThrow('Unexpected TUM 3.5.0 archive SHA-256')
  })

  it('rejects existing target, bad PAC entries, missing portrait and bad DEF format', async () => {
    await expect(
      runTumImport(tempDirs, { preExistingTarget: true }),
    ).rejects.toThrow(/existe déjà/)
    await expect(runTumImport(tempDirs, { pacEntries: [] })).rejects.toThrow(
      /No resource/,
    )
    await expect(
      runTumImport(tempDirs, {
        pacEntries: [
          { name: 'cr224.def', bytes: Buffer.from('ab'), reportedSize: 99 },
        ],
      }),
    ).rejects.toThrow(/Invalid bounds/)
    await expect(
      runTumImport(tempDirs, { smallDef: buildIndexedDef(2, 0, 'short.pcx') }),
    ).rejects.toThrow(/missing frame/)
    await expect(
      runTumImport(tempDirs, {
        smallDef: buildIndexedDef(225, 224, 'bad.pcx', { format: 4 }),
      }),
    ).rejects.toThrow(/invalid dimensions or format/)
  })
})
