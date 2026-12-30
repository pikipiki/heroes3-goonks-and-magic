import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

function buildMinimalDef(pixelIndex: number, extraPadding = 0): Buffer {
  const header = Buffer.alloc(784)

  header.writeUInt32LE(1, 12)
  header[16 + 10 * 3] = 100
  header[16 + 10 * 3 + 1] = 150
  header[16 + 10 * 3 + 2] = 200
  header[16 + 11 * 3] = 200
  header[16 + 11 * 3 + 1] = 80
  header[16 + 11 * 3 + 2] = 40

  const groupHeader = Buffer.alloc(16 + 17)

  groupHeader.writeUInt32LE(1, 4)
  groupHeader.write('f0.pcx', 16, 13, 'latin1')
  groupHeader.writeUInt32LE(784 + groupHeader.length, 29)

  const frameHead = Buffer.alloc(32)

  frameHead.writeUInt32LE(0, 4)
  frameHead.writeUInt32LE(2, 8)
  frameHead.writeUInt32LE(1, 12)
  frameHead.writeUInt32LE(2, 16)
  frameHead.writeUInt32LE(1, 20)

  return Buffer.concat([
    header,
    groupHeader,
    frameHead,
    Buffer.from([0, pixelIndex]),
    Buffer.alloc(extraPadding),
  ])
}

function buildLodArchive(entries: { name: string; bytes: Buffer }[]): Buffer {
  const header = Buffer.alloc(92)

  header.write('LOD\0', 0, 'ascii')
  header.writeUInt32LE(entries.length, 8)

  const table = Buffer.alloc(entries.length * 32)
  let offset = 92 + table.length
  const bodies: Buffer[] = []

  entries.forEach((entry, idx) => {
    const pos = idx * 32

    table.write(entry.name, pos, 16, 'ascii')
    table.writeUInt32LE(offset, pos + 16)
    table.writeUInt32LE(entry.bytes.length, pos + 20)
    table.writeUInt32LE(0, pos + 28)
    bodies.push(entry.bytes)
    offset += entry.bytes.length
  })

  return Buffer.concat([header, table, ...bodies])
}

function writeJson(filePath: string, value: unknown): void {
  nodeFs.mkdirSync(path.dirname(filePath), { recursive: true })
  nodeFs.writeFileSync(filePath, JSON.stringify(value))
}

function seedCoreAssets(tmpDir: string, defOrig8: Buffer): void {
  const dataDir = path.join(
    tmpDir,
    'work/game-data/homm3eng/home/web_user/.local/share/vcmi/Data',
  )

  nodeFs.mkdirSync(dataDir, { recursive: true })
  nodeFs.writeFileSync(
    path.join(dataDir, 'H3sprite.lod'),
    buildLodArchive([
      { name: 'coreA.def', bytes: buildMinimalDef(10, 0) },
      { name: 'coreB.def', bytes: buildMinimalDef(10, 4) },
    ]),
  )
  nodeFs.writeFileSync(
    path.join(dataDir, 'H3ab_spr.lod'),
    buildLodArchive([{ name: 'orig8.def', bytes: defOrig8 }]),
  )
  writeJson(
    path.join(tmpDir, 'work/vcmi-wasm/config/creatures/sub/core.json'),
    {
      coreA: {
        name: { singular: 'Core A' },
        graphics: { animation: 'coreA.def' },
        meta: { nested: 1 },
        tags: ['a'],
      },
      coreADup: { name: 'Core A Dup', graphics: { animation: 'coreA.def' } },
      coreB: {
        name: { singular: 'Core B' },
        graphics: { animation: 'coreB.def' },
      },
      missingAnim: { name: 'Missing', graphics: { animation: 'absent.def' } },
    },
  )
  nodeFs.writeFileSync(
    path.join(tmpDir, 'work/vcmi-wasm/config/creatures/sub/ignore.txt'),
    'noop',
  )
  writeJson(path.join(tmpDir, 'work/vcmi-wasm/config/factions/factions.json'), {
    'core:castle': {
      town: {
        creatures: [
          ['coreA', 'core:coreA', 'coreADup', 'coreB', 'missingAnim', 'ghost'],
          ['lv8Unit', 'lv8NoOrig', 'finalMatchOrig'],
        ],
      },
    },
    'core:neutral': { town: { creatures: [['coreA']] } },
    'core:empty': {},
  })
}

function seedModOverlays(tmpDir: string, defOrig8: Buffer): void {
  writeJson(path.join(tmpDir, 'mod/wake-of-gods/Mods/level8Units/mod.json'), {
    creatures: ['config/creatures/lv8Unit', 'config/creatures/lv8NoOrig'],
  })
  writeJson(
    path.join(
      tmpDir,
      'mod/wake-of-gods/Mods/level8Units/content/config/creatures/lv8Unit.json',
    ),
    {
      lv8Unit: {
        name: { singular: 'Lv8 Unit' },
        graphics: { animation: 'orig8.def' },
      },
    },
  )
  writeJson(
    path.join(
      tmpDir,
      'mod/wake-of-gods/Mods/level8Units/content/config/creatures/lv8NoOrig.json',
    ),
    {
      lv8NoOrig: {
        name: 'Lv8 No Orig',
        graphics: { animation: 'missingOrig.def' },
      },
    },
  )
  writeJson(path.join(tmpDir, 'mod/third-upgrades/mod.json'), {
    creatures: ['config/patch.json'],
    factions: ['config/factions.json'],
  })
  writeJson(path.join(tmpDir, 'mod/third-upgrades/content/config/patch.json'), {
    'core:coreA': { meta: { extra: 2 }, tags: { replaced: true } },
    'wake-of-gods.level8units:lv8NoOrig': {
      graphics: { animation: 'coreA.def' },
    },
    finalMatchOrig: {
      name: { singular: 'Final Match' },
      graphics: { animation: 'final8.def' },
    },
  })
  writeJson(
    path.join(tmpDir, 'mod/third-upgrades/content/config/factions.json'),
    {},
  )
  writeJson(path.join(tmpDir, 'mod/tum-era/mod.json'), {
    factions: ['config/factions'],
  })
  writeJson(path.join(tmpDir, 'mod/tum-era/content/config/factions.json'), {})

  const tumSprites = path.join(tmpDir, 'mod/tum-era/content/sprites')

  nodeFs.mkdirSync(tumSprites, { recursive: true })
  nodeFs.writeFileSync(path.join(tumSprites, 'final8.def'), defOrig8)
  nodeFs.writeFileSync(
    path.join(tmpDir, 'mod/tum-era/content/misc.txt'),
    'ignored-path',
  )

  const lv8Data = path.join(
    tmpDir,
    'mod/wake-of-gods/Mods/level8Units/content/data',
  )

  nodeFs.mkdirSync(lv8Data, { recursive: true })
  nodeFs.writeFileSync(path.join(lv8Data, 'table.txt'), 'ok')
}

describe('scripts/audit/creature-skins.mjs coverage', () => {
  const originalCwd = process.cwd()
  const tempDirs: string[] = []

  afterEach(() => {
    process.chdir(originalCwd)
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

  it('audits evolution rosters, duplicates, graphic-fix matches and unresolved skins', async () => {
    const tmpDir = nodeFs.mkdtempSync(
      path.join(nodeOs.tmpdir(), 'goonk-skins-'),
    )

    tempDirs.push(tmpDir)

    const defOrig8 = buildMinimalDef(11, 0)

    seedCoreAssets(tmpDir, defOrig8)
    seedModOverlays(tmpDir, defOrig8)

    vi.doMock('node:module', () => ({
      createRequire: () => () => ({
        parse: (text: string): unknown => JSON.parse(text),
      }),
    }))

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    process.chdir(tmpDir)

    await import('../../scripts/audit/creature-skins.mjs')

    const report: unknown = JSON.parse(
      nodeFs.readFileSync(
        path.join(tmpDir, 'outputs/creature-skin-audit/report.json'),
        'utf8',
      ),
    )

    if (typeof report !== 'object') {
      throw new Error('Expected a creature skin report object')
    }

    if (report === null) {
      throw new Error('Missing creature skin report')
    }

    if (!('families' in report)) {
      throw new Error('Missing family count')
    }

    if (!('duplicates' in report)) {
      throw new Error('Missing duplicates')
    }

    if (!('originalGraphicFixDuplicates' in report)) {
      throw new Error('Missing original graphic fix duplicates')
    }

    if (!('unresolved' in report)) {
      throw new Error('Missing unresolved skins')
    }

    if (!(report.duplicates instanceof Array)) {
      throw new Error('Expected a list of duplicates')
    }

    expect(report.families).toBe(2)
    expect(
      report.duplicates.some(
        (dup: { identicalAnimation: boolean; identicalFirstFrame: boolean }) =>
          dup.identicalAnimation,
      ),
    ).toBe(true)
    expect(
      report.duplicates.some(
        (dup: { identicalAnimation: boolean; identicalFirstFrame: boolean }) =>
          !dup.identicalAnimation && dup.identicalFirstFrame,
      ),
    ).toBe(true)
    expect(report.originalGraphicFixDuplicates).toHaveLength(1)
    expect(report.unresolved).toEqual([
      { id: 'core:missingAnim', animation: 'absent' },
    ])
    expect(logSpy).toHaveBeenCalled()
  })
})
