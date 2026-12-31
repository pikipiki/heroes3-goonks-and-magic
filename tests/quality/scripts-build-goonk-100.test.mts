import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  ImagePipeline,
  BuildingTable,
  CastleFaction,
} from './scripts-build-goonk-100.test.types.mts'

function writeJson(filePath: string, value: unknown): void {
  nodeFs.mkdirSync(path.dirname(filePath), { recursive: true })
  nodeFs.writeFileSync(filePath, JSON.stringify(value))
}

function createFakeSharp(writtenImages: string[]): () => ImagePipeline {
  return function sharpMock(): ImagePipeline {
    const chain: ImagePipeline = {
      metadata: async () => ({ width: 400, height: 400 }),
      extract: () => chain,
      trim: () => chain,
      resize: () => chain,
      extend: () => chain,
      composite: () => chain,
      png: () => chain,
      toBuffer: async () => Buffer.from('img'),
      toFile: async (dest) => {
        writtenImages.push(dest)
      },
    }

    return chain
  }
}

function buildCastleFaction(): CastleFaction {
  const buildings: BuildingTable = {
    villageHall: { cost: {} },
    townHall: {},
    cityHall: {},
    capitol: {},
    tavern: {},
    nullSlot: null,
  }

  for (let lvl = 1; lvl <= 7; lvl += 1) {
    buildings[`dwellingLvl${lvl}`] = {}
    buildings[`dwellingUpLvl${lvl}`] = {}
  }

  return {
    castle: {
      index: 0,
      town: {
        siege: {},
        structures: { hall: { id: 1 }, emptySlot: null },
        buildings,
      },
    },
  }
}

function seedGoonkWorkspace(tmpRoot: string, withSounds: boolean): string {
  const workDir = path.join(tmpRoot, 'work')
  const browserTestsDir = path.join(workDir, 'browser-tests')
  const artOutDir = path.join(tmpRoot, 'outputs/goonk-art')

  nodeFs.mkdirSync(browserTestsDir, { recursive: true })
  nodeFs.mkdirSync(artOutDir, { recursive: true })
  nodeFs.mkdirSync(
    path.join(
      workDir,
      'game-data/homm3eng/home/web_user/.local/share/vcmi/Maps',
    ),
    { recursive: true },
  )

  const sampleImg = path.join(tmpRoot, 'src-art.png')

  nodeFs.writeFileSync(sampleImg, 'png')

  const castleAlreadyInOut = path.join(artOutDir, 'castle.png')

  nodeFs.writeFileSync(castleAlreadyInOut, 'png')
  writeJson(path.join(workDir, 'goonk-reference/assets.json'), {
    pink: sampleImg,
    lancer: sampleImg,
    archer: sampleImg,
    fart: sampleImg,
    vomit: sampleImg,
    blue: sampleImg,
    fire: sampleImg,
    evolution: sampleImg,
    castle: castleAlreadyInOut,
  })
  writeJson(
    path.join(workDir, 'vcmi-wasm/config/factions/castle.json'),
    buildCastleFaction(),
  )
  writeJson(path.join(tmpRoot, 'mod/goonk/mod.json'), { name: 'Old' })
  writeJson(path.join(tmpRoot, 'mod/goonk/Content/config/spell-chances.json'), {
    magicArrow: 10,
  })

  if (withSounds) {
    const soundsDir = path.join(tmpRoot, 'mod/goonk/Content/Sounds')

    nodeFs.mkdirSync(soundsDir, { recursive: true })
    nodeFs.writeFileSync(path.join(soundsDir, 'nose.wav'), 'RIFF')
  }

  const copiedFiles = [
    'Content/config/adventure-objects.json',
    'Content/translation/adventures-english.json',
    'Content/translation/adventures-french.json',
    'Content/config/progression-objects.json',
    'Content/config/troop-banners.json',
    'Content/config/stock-banner-descriptions.json',
    'Content/Sprites/goonk/emerald-tower.def',
    'Content/config/hero-specialists.json',
    'Content/config/specialist-classes.json',
    'Content/translation/progression-english.json',
    'Content/translation/progression-french.json',
  ]

  for (const rel of copiedFiles) {
    const target = path.join(tmpRoot, 'mod/goonk', rel)

    nodeFs.mkdirSync(path.dirname(target), { recursive: true })
    nodeFs.writeFileSync(target, '{}')
  }

  return browserTestsDir
}

async function runBuildGoonk(
  tempDirs: string[],
  withSounds: boolean,
): Promise<{ tmpRoot: string; writtenImages: string[] }> {
  vi.resetModules()

  const tmpRoot = nodeFs.realpathSync(
    nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-bld-')),
  )

  tempDirs.push(tmpRoot)

  const browserTestsDir = seedGoonkWorkspace(tmpRoot, withSounds)
  const writtenImages: string[] = []
  const fakeSharp = createFakeSharp(writtenImages)

  process.chdir(browserTestsDir)
  vi.doMock('./vitest-sharp-stub.mts', () => ({ default: fakeSharp }))
  vi.doMock('./vitest-json5-stub.mts', () => ({
    default: { parse: (txt: string): unknown => JSON.parse(txt) },
  }))
  vi.doMock('node:child_process', () => ({
    execFileSync: (bin: string) => (bin === 'python3' ? '[]' : ''),
  }))
  vi.doMock('../../work/browser-tests/goonk-animation-profiles.mjs', () => ({
    applyCreatureTiming: () => {},
    rebuildMotionProfiles: () => {},
  }))
  vi.doMock('../../work/browser-tests/build-goonk-town.mjs', () => ({
    buildTown: async () => {},
  }))
  vi.doMock('../../work/browser-tests/build-goonk-motion.mjs', () => ({
    buildMotion: async () => {},
  }))
  vi.doMock('../../scripts/localize-goonk.mjs', () => ({}))
  vi.doMock('../../work/browser-tests/build-goonk-third.mjs', () => ({}))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await import('../../work/browser-tests/build-goonk.mjs')

  return { tmpRoot, writtenImages }
}

describe('work/browser-tests/build-goonk.mjs coverage', () => {
  const originalCwd = process.cwd()
  const tempDirs: string[] = []

  afterEach(() => {
    process.chdir(originalCwd)
    vi.doUnmock('./vitest-sharp-stub.mts')
    vi.doUnmock('./vitest-json5-stub.mts')
    vi.doUnmock('node:child_process')
    vi.doUnmock('../../work/browser-tests/goonk-animation-profiles.mjs')
    vi.doUnmock('../../work/browser-tests/build-goonk-town.mjs')
    vi.doUnmock('../../work/browser-tests/build-goonk-motion.mjs')
    vi.doUnmock('../../scripts/localize-goonk.mjs')
    vi.doUnmock('../../work/browser-tests/build-goonk-third.mjs')
    vi.restoreAllMocks()
    vi.resetModules()

    while (tempDirs.length > 0) {
      nodeFs.rmSync(required(tempDirs.pop(), 'temporary workspace'), {
        recursive: true,
        force: true,
      })
    }
  })

  it('rebuilds the Goonk mod with and without source sounds', async () => {
    const first = await runBuildGoonk(tempDirs, true)

    expect(first.writtenImages.length).toBeGreaterThan(80)
    expect(
      nodeFs.existsSync(path.join(first.tmpRoot, 'outputs/goonk-units.json')),
    ).toBe(true)

    const second = await runBuildGoonk(tempDirs, false)

    expect(
      nodeFs.existsSync(
        path.join(second.tmpRoot, 'outputs/goonk-art/pink.png'),
      ),
    ).toBe(true)
  })
})
