import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const originalArgv = process.argv

interface SharpToBufferOptions {
  resolveWithObject?: boolean
}

interface SharpChain {
  ensureAlpha: () => SharpChain
  raw: () => SharpChain
  resize: () => SharpChain
  extract: () => SharpChain
  flop: () => SharpChain
  composite: () => SharpChain
  png: () => SharpChain
  webp: () => SharpChain
  toFile: () => Promise<unknown>
  metadata: () => Promise<{ width: number; height: number }>
  toBuffer: (opts: SharpToBufferOptions | undefined) => Promise<unknown>
}

interface AdibouInput {
  create?: {
    width?: number
    height?: number
  }
}

interface AdibouChain {
  trim: () => AdibouChain
  resize: () => AdibouChain
  composite: () => AdibouChain
  ensureAlpha: () => AdibouChain
  raw: () => AdibouChain
  png: () => AdibouChain
  toFile: () => Promise<unknown>
  toBuffer: (opts: SharpToBufferOptions | undefined) => Promise<unknown>
}

interface AdibouModule {
  buildAdibouDwelling: () => Promise<unknown>
}

type WriteEntry = [string, unknown]

function makeFakeSharpForPack(): () => SharpChain {
  const width = 16
  const height = 600
  const sheet = Buffer.alloc(width * height * 4)

  for (let col = 0; col < 4; col++) {
    sheet[(10 * width + col * 4 + 1) * 4 + 3] = 255
    sheet[(500 * width + col * 4 + 1) * 4 + 3] = 255
    sheet[(560 * width + col * 4 + 1) * 4 + 3] = 255
  }

  const chain: SharpChain = {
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
    toBuffer: async (
      opts: SharpToBufferOptions | undefined,
    ): Promise<unknown> =>
      opts?.resolveWithObject
        ? { data: sheet, info: { width, height } }
        : Buffer.from('img'),
  }

  return () => chain
}

function makeFakeSharpForAdibou(): (
  input: AdibouInput | undefined,
) => AdibouChain {
  const rawBuffer = (width: number, height: number): Buffer => {
    const data = Buffer.alloc(width * height * 4)

    data[(Math.floor(height / 2) * width + Math.floor(width / 2)) * 4 + 3] = 255

    return data
  }

  return (input: AdibouInput | undefined): AdibouChain => {
    const state = {
      width: input?.create?.width || 112,
      height: input?.create?.height || 137,
    }
    const chain: AdibouChain = {
      trim: () => chain,
      resize: () => chain,
      composite: () => chain,
      ensureAlpha: () => chain,
      raw: () => chain,
      png: () => chain,
      toFile: async () => ({}),
      toBuffer: async (
        opts: SharpToBufferOptions | undefined,
      ): Promise<unknown> => {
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
  const runPack = async (hasSolar: boolean): Promise<WriteEntry[]> => {
    const writes: WriteEntry[] = []

    vi.resetModules()
    vi.doMock('node:module', () => ({
      createRequire: () => () => makeFakeSharpForPack(),
    }))
    vi.doMock('node:fs', () => ({
      default: {
        existsSync: () => hasSolar,
        writeFileSync: (target: unknown, body: unknown) =>
          writes.push([String(target), body]),
      },
    }))
    await import('../../scripts/pack-goonk-hd-portraits.mjs')

    return writes
  }

  const withSolar = await runPack(true)

  if (withSolar[0] === undefined) {
    throw new Error('Missing solar entry')
  }

  expect(withSolar[0][1]).toContain('maillemaillesolar')

  const withoutSolar = await runPack(false)

  if (withoutSolar[0] === undefined) {
    throw new Error('Missing solar entry')
  }

  expect(withoutSolar[0][1]).not.toContain('maillemaillesolar')
})

it('covers build-adibou-dwelling export and CLI entrypoint without touching disk', async () => {
  const scriptPath = path.resolve(repoRoot, 'scripts/build-adibou-dwelling.mjs')

  const runAdibou = async (
    asCli: boolean,
  ): Promise<{ mod: AdibouModule; writes: WriteEntry[] }> => {
    const writes: WriteEntry[] = []

    vi.resetModules()
    vi.doMock('node:module', () => ({
      createRequire: () => () => makeFakeSharpForAdibou(),
    }))
    vi.doMock('node:fs', () => ({
      default: {
        mkdirSync: vi.fn(),
        readFileSync: (file: unknown) => {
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
        writeFileSync: (target: unknown, body: unknown) =>
          writes.push([String(target), body]),
      },
    }))

    if (originalArgv[0] === undefined) {
      throw new Error('Missing original argv entry')
    }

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
