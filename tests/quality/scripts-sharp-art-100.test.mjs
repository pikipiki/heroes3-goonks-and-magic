import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const originalArgv = process.argv

function makeFakeSharpForPack() {
  const width = 16
  const height = 600
  const sheet = Buffer.alloc(width * height * 4)

  for (let col = 0; col < 4; col++) {
    sheet[(10 * width + col * 4 + 1) * 4 + 3] = 255
    sheet[(500 * width + col * 4 + 1) * 4 + 3] = 255
    sheet[(560 * width + col * 4 + 1) * 4 + 3] = 255
  }

  const chain = {
    ensureAlpha: () => chain,
    raw: () => chain,
    resize: () => chain,
    extract: () => chain,
    flop: () => chain,
    composite: () => chain,
    png: () => chain,
    webp: () => chain,
    toFile: async () => ({}),
    metadata: async () => ({ width: 512, height: 512 }),
    toBuffer: async (opts) =>
      opts?.resolveWithObject
        ? { data: sheet, info: { width, height } }
        : Buffer.from('img'),
  }

  return () => chain
}

function makeFakeSharpForAdibou() {
  const rawBuffer = (width, height) => {
    const data = Buffer.alloc(width * height * 4)

    data[(Math.floor(height / 2) * width + Math.floor(width / 2)) * 4 + 3] = 255

    return data
  }

  return (input) => {
    const state = {
      width: input?.create?.width || 112,
      height: input?.create?.height || 137,
    }
    const chain = {
      trim: () => chain,
      resize: () => chain,
      composite: () => chain,
      ensureAlpha: () => chain,
      raw: () => chain,
      png: () => chain,
      toFile: async () => ({}),
      toBuffer: async (opts) => {
        if (opts?.resolveWithObject) {
          const is2x = Buffer.isBuffer(input) && input.length === 2
          const width = is2x ? 224 : 112
          const height = is2x ? 274 : 137

          return { data: rawBuffer(width, height), info: { width, height } }
        }

        return state.width === 224 ? Buffer.from([1, 2]) : Buffer.from([1])
      },
    }

    return chain
  }
}

afterEach(() => {
  process.argv = originalArgv
  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('node:module')
  vi.restoreAllMocks()
})

it('covers pack-goonk-hd-portraits with and without optional solar portrait', async () => {
  const runPack = async (hasSolar) => {
    const writes = []

    vi.resetModules()
    vi.doMock('node:module', () => ({
      createRequire: () => () => makeFakeSharpForPack(),
    }))
    vi.doMock('node:fs', () => ({
      default: {
        existsSync: () => hasSolar,
        writeFileSync: (target, body) => writes.push([String(target), body]),
      },
    }))
    await import('../../scripts/pack-goonk-hd-portraits.mjs')

    return writes
  }

  const withSolar = await runPack(true)

  expect(withSolar[0][1]).toContain('maillemaillesolar')

  const withoutSolar = await runPack(false)

  expect(withoutSolar[0][1]).not.toContain('maillemaillesolar')
})

it('covers build-adibou-dwelling export and CLI entrypoint without touching disk', async () => {
  const scriptPath = path.resolve(repoRoot, 'scripts/build-adibou-dwelling.mjs')

  const runAdibou = async (asCli) => {
    const writes = []

    vi.resetModules()
    vi.doMock('node:module', () => ({
      createRequire: () => () => makeFakeSharpForAdibou(),
    }))
    vi.doMock('node:fs', () => ({
      default: {
        mkdirSync: vi.fn(),
        readFileSync: (file) => {
          if (String(file).endsWith('faction.json')) {
            return JSON.stringify({
              goonk: {
                town: {
                  buildings: { dwellingLvl8: {}, dwellingUpLvl8: {} },
                },
              },
            })
          }

          return JSON.stringify({})
        },
        writeFileSync: (target, body) => writes.push([String(target), body]),
      },
    }))
    process.argv = [originalArgv[0], asCli ? scriptPath : 'other.mjs']

    return {
      mod: await import('../../scripts/build-adibou-dwelling.mjs'),
      writes,
    }
  }

  const { mod, writes } = await runAdibou(false)

  await mod.buildAdibouDwelling()

  expect(writes.some(([target]) => target.endsWith('french.json'))).toBe(true)

  const cliRun = await runAdibou(true)

  expect(
    cliRun.writes.some(([target]) => target.endsWith('faction.json')),
  ).toBe(true)
})
