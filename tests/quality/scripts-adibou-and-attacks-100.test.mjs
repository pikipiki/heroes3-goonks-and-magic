import nodeFs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const contentDir = path.join(repoRoot, 'mod/goonk/Content')
const tumDir = path.join(repoRoot, 'mod/tum-era/content/config')
const realReadFileSync = nodeFs.readFileSync.bind(nodeFs)

const attackSheetDims = new Map([
  ['base-attack-v8.png', { width: 64, height: 56, rows: 7, cols: 8 }],
  ['royal-attack-v8.png', { width: 64, height: 56, rows: 7, cols: 8 }],
  ['exalted-attack-v8.png', { width: 64, height: 56, rows: 7, cols: 8 }],
  ['solar-attack-v6.png', { width: 16, height: 12, rows: 3, cols: 4 }],
  ['adibou-attack-v7.png', { width: 24, height: 16, rows: 4, cols: 6 }],
])

function createAdibouSharpMock(writtenImages) {
  return function sharpMock(input) {
    const isCreate =
      typeof input === 'object' && input !== null && 'create' in input
    const chain = {
      metadata: async () =>
        typeof input === 'string'
          ? { width: 24, height: 16 }
          : { width: 8, height: 12 },
      extract: () => chain,
      trim: () => chain,
      resize: () => chain,
      composite: () => chain,
      png: () => chain,
      toBuffer: async () => Buffer.from(isCreate ? 'canvas' : 'tile'),
      toFile: async (dest) => writtenImages.push(dest),
    }

    return chain
  }
}

function makeSheetPixels(dims, empty) {
  const data = Buffer.alloc(dims.width * dims.height * 4)

  if (empty) {
    return data
  }

  const cellW = Math.floor(dims.width / dims.cols)
  const cellH = Math.floor(dims.height / dims.rows)

  for (let row = 0; row < dims.rows; row += 1) {
    for (let col = 0; col < dims.cols; col += 1) {
      const startX = col * cellW
      const startY = row * cellH

      for (let offY = 1; offY <= 2; offY += 1) {
        for (let offX = 1; offX <= 2; offX += 1) {
          data[((startY + offY) * dims.width + (startX + offX)) * 4 + 3] = 255
        }
      }

      if (row === 0 && col === 0 && cellW >= 8 && cellH >= 8) {
        data[
          ((startY + cellH - 1) * dims.width + (startX + cellW - 1)) * 4 + 3
        ] = 255
      }
    }
  }

  return data
}

function cropBoxToJsonBuffer(dims, box, emptyMode) {
  const full = makeSheetPixels(dims, emptyMode)
  const out = Buffer.alloc(box.width * box.height * 4)

  for (let row = 0; row < box.height; row += 1) {
    for (let col = 0; col < box.width; col += 1) {
      const src = ((box.top + row) * dims.width + (box.left + col)) * 4
      const dst = (row * box.width + col) * 4

      full.copy(out, dst, src, src + 4)
    }
  }

  return Buffer.from(
    JSON.stringify({
      width: box.width,
      height: box.height,
      pixels: Array.from(out),
    }),
  )
}

function createAttacksSharpMock(writtenImages, emptyMode) {
  return function sharpMock(input) {
    const state = {
      box: null,
      rawPayload: Buffer.isBuffer(input) ? input : null,
      sourceKey: typeof input === 'string' ? path.basename(input) : null,
    }
    const chain = {
      ensureAlpha: () => chain,
      raw: () => chain,
      extract: (box) => {
        state.box = box

        return chain
      },
      resize: () => chain,
      composite: () => chain,
      png: () => chain,
      toBuffer: async (opts) => {
        if (opts?.resolveWithObject) {
          if (state.rawPayload) {
            const meta = JSON.parse(state.rawPayload.toString('utf8'))

            return {
              data: Buffer.from(meta.pixels),
              info: { width: meta.width, height: meta.height },
            }
          }

          const dims = attackSheetDims.get(state.sourceKey)

          return {
            data: makeSheetPixels(dims, emptyMode),
            info: { width: dims.width, height: dims.height },
          }
        }

        if (state.box) {
          return cropBoxToJsonBuffer(
            attackSheetDims.get(state.sourceKey),
            state.box,
            emptyMode,
          )
        }

        return Buffer.from('png')
      },
      toFile: async (dest) => {
        writtenImages.push(dest)
      },
    }

    return chain
  }
}

function createAdibouSeedFiles() {
  return new Map([
    [
      path.join(contentDir, 'config/creatures.json'),
      JSON.stringify({
        adibou: { graphics: {} },
        elementalist: { graphics: {} },
      }),
    ],
    [
      path.join(contentDir, 'translation/french.json'),
      JSON.stringify({
        'creatures.goonk.planeswalker.name.singular': 'Old',
        'creatures.goonk.elementalist.description': 'OldDesc',
      }),
    ],
    [
      path.join(contentDir, 'config/faction.json'),
      JSON.stringify({
        goonk: {
          town: {
            creatures: [[], [], [], [], [], [], [], ['old']],
            buildings: {
              dwellingLvl8: { description: 'old' },
              dwellingUpLvl8: { description: 'old' },
            },
          },
        },
      }),
    ],
    [
      path.join(tumDir, 'era-bridge-experience.json'),
      JSON.stringify({
        creatures: {
          'goonk:planeswalker': { rank: 1 },
          'goonk:elementalist': { rank: 2 },
        },
      }),
    ],
    [
      path.join(tumDir, 'era-bridge-skeleton-transformations.json'),
      JSON.stringify({
        creatures: {
          'goonk:planeswalker': 'bone',
          'goonk:elementalist': 'bone2',
        },
      }),
    ],
  ])
}

async function runBuildGoonkAttacks({ hasMissile, emptyMode }) {
  vi.resetModules()

  const writtenFiles = new Map()
  const writtenImages = []
  const fakeSharp = createAttacksSharpMock(writtenImages, emptyMode)
  const creaturesJson = JSON.stringify({
    fireSolar: {
      graphics: hasMissile
        ? {
            animation: 'goonk/fire-solar',
            missile: { attackClimaxFrame: 3 },
          }
        : { animation: 'goonk/fire-solar' },
    },
  })
  const solarJson = JSON.stringify({
    sequences: [
      { group: 10, frames: ['a', 'b'] },
      { group: 12, frames: ['a', 'b', 'c', 'd'] },
      { group: 15, frames: ['a', 'b', 'c', 'd', 'e'] },
      { group: 20, frames: ['a'] },
    ],
  })

  vi.doMock('node:module', () => ({ createRequire: () => () => fakeSharp }))
  vi.doMock('node:fs', () => ({
    default: {
      mkdirSync: () => {},
      readFileSync: (filePath, encoding) => {
        if (filePath === path.join(contentDir, 'config/creatures.json')) {
          return creaturesJson
        }

        if (
          filePath === path.join(contentDir, 'Sprites/goonk/fire-solar.json')
        ) {
          return solarJson
        }

        return realReadFileSync(filePath, encoding)
      },
      writeFileSync: (filePath, text) => {
        writtenFiles.set(filePath, text)
      },
    },
  }))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await import('../../scripts/build-goonk-attacks.mjs')

  return { writtenFiles, writtenImages }
}

describe('build-adibou and build-goonk-attacks coverage', () => {
  afterEach(() => {
    vi.doUnmock('../../scripts/build-goonk-attacks.mjs')
    vi.doUnmock('../../scripts/pack-goonk-hd-portraits.mjs')
    vi.doUnmock('../../scripts/build-goonk-preview-focus.mjs')
    vi.doUnmock('../../scripts/build-adibou-dwelling.mjs')
    vi.doUnmock('node:module')
    vi.doUnmock('node:fs')
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('covers build-adibou end-to-end with mocked sharp, fs and child steps', async () => {
    const writtenFiles = new Map()
    const writtenImages = []
    const focusSpy = vi.fn(async () => {})
    const dwellingSpy = vi.fn(async () => {})
    const seedFiles = createAdibouSeedFiles()
    const fakeSharp = createAdibouSharpMock(writtenImages)

    vi.doMock('node:module', () => ({ createRequire: () => () => fakeSharp }))
    vi.doMock('node:fs', () => ({
      default: {
        mkdirSync: () => {},
        readFileSync: (filePath, encoding) =>
          writtenFiles.get(filePath) ??
          seedFiles.get(filePath) ??
          realReadFileSync(filePath, encoding),
        writeFileSync: (filePath, text) => {
          writtenFiles.set(filePath, text)
        },
      },
    }))
    vi.doMock('../../scripts/build-goonk-attacks.mjs', () => ({}))
    vi.doMock('../../scripts/pack-goonk-hd-portraits.mjs', () => ({}))
    vi.doMock('../../scripts/build-goonk-preview-focus.mjs', () => ({
      buildGoonkPreviewFocus: focusSpy,
    }))
    vi.doMock('../../scripts/build-adibou-dwelling.mjs', () => ({
      buildAdibouDwelling: dwellingSpy,
    }))

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    await import('../../scripts/build-adibou.mjs')

    const creaturesOut = JSON.parse(
      writtenFiles.get(path.join(contentDir, 'config/creatures.json')),
    )

    expect(creaturesOut.adibou.upgrades).toEqual(['adibouRoyal'])
    expect(creaturesOut.adibouRoyal.abilities.royalHoot.type).toBe(
      'SPELL_AFTER_ATTACK',
    )
    expect(writtenImages.length).toBeGreaterThan(100)
    expect(focusSpy).toHaveBeenCalledTimes(1)
    expect(dwellingSpy).toHaveBeenCalledTimes(1)
    expect(logSpy).toHaveBeenCalled()
  })

  it('covers build-goonk-attacks grids, missile climax, fallback and empty pose', async () => {
    const solarPath = path.join(contentDir, 'Sprites/goonk/fire-solar.json')
    const withMissile = await runBuildGoonkAttacks({
      hasMissile: true,
      emptyMode: false,
    })

    expect(withMissile.writtenImages.length).toBeGreaterThan(200)
    expect(
      JSON.parse(withMissile.writtenFiles.get(solarPath)).sequences[2].frames,
    ).toHaveLength(5)

    const withoutMissile = await runBuildGoonkAttacks({
      hasMissile: false,
      emptyMode: false,
    })

    expect(withoutMissile.writtenFiles.has(solarPath)).toBe(true)
    await expect(
      runBuildGoonkAttacks({ hasMissile: true, emptyMode: true }),
    ).rejects.toThrow(/Empty attack pose/)
  })
})
