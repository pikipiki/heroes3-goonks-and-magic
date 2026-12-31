import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'
import type { PreviewFiles } from './scripts-goonk-and-native-texts-100.test.types.mts'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs: string[] = []
const originalArgv = requireFixture(process.argv, 'nodeArguments')
const originalCwd = process.cwd()

function makeTempDir(prefix: string): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function makeFakeRgbaBuffer(
  width: number,
  height: number,
  boxes: readonly [number, number, number, number][],
): Buffer {
  const data = Buffer.alloc(width * height * 4)

  for (const [left, top, right, bottom] of boxes) {
    for (let ypos = top; ypos <= bottom; ypos++) {
      for (let xpos = left; xpos <= right; xpos++) {
        data[(ypos * width + xpos) * 4 + 3] = 255
      }
    }
  }

  return data
}

afterEach(() => {
  process.argv = originalArgv
  process.chdir(originalCwd)
  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('node:module')
  vi.doUnmock('../../scripts/era-bridge/resources.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('covers build-goonk-progression on fresh and pre-populated mod manifests', async () => {
  const tmp = makeTempDir('goonk-prog-')
  const defSrc = path.join(
    tmp,
    'mod/wake-of-gods/Mods/mapObjects/content/sprites/mapObjects/zobj007.def',
  )

  nodeFs.mkdirSync(path.dirname(defSrc), { recursive: true })
  nodeFs.writeFileSync(defSrc, 'def-bytes')
  nodeFs.mkdirSync(path.join(tmp, 'mod/goonk/Content/config'), {
    recursive: true,
  })
  nodeFs.mkdirSync(path.join(tmp, 'mod/goonk/Content/translation'), {
    recursive: true,
  })
  nodeFs.writeFileSync(
    path.join(tmp, 'mod/goonk/mod.json'),
    JSON.stringify({ french: { translations: [] } }),
  )
  process.chdir(tmp)

  vi.resetModules()
  await import('../../scripts/build-goonk-progression.mjs')
  vi.resetModules()
  await import('../../scripts/build-goonk-progression.mjs')

  const modJson = requireFixture(
    JSON.parse(
      nodeFs.readFileSync(path.join(tmp, 'mod/goonk/mod.json'), 'utf8'),
    ),
    'progressionManifest',
  )

  expect(modJson.objects).toContain('config/progression-objects.json')
  expect(modJson.french.translations).toContain(
    'translation/progression-french.json',
  )
})

it('covers import-ui-native-texts with mocked JSON5, LOD archive, and config tables', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const writes = new Map<string, string>()

  vi.resetModules()
  vi.doMock('node:module', () => ({
    createRequire: () => () => ({ parse: JSON.parse }),
  }))
  vi.doMock('../../scripts/era-bridge/resources.mjs', () => ({
    readEraArchive: () => ({
      extract: (name: string) => {
        if (name === 'CRTRAITS.TXT') return Buffer.from('cr', 'latin1')

        if (name === 'HCTRAITS.TXT')
          return Buffer.from('Knight\t1.5\nBad\tx\n', 'latin1')

        if (name === 'ARTRAITS.TXT')
          return Buffer.from('Sword\t100\nBad\tx\n', 'latin1')

        const cols = Array.from({ length: 35 }, () => '0')

        cols[0] = 'Fireball'
        cols[2] = '15'

        return Buffer.from(`${cols.join('\t')}\n`, 'latin1')
      },
    }),
    readCreatureTable: () => [
      { name: { singular: 'Pikeman', plural: 'Pikemen' } },
    ],
  }))
  vi.doMock('node:fs', () => ({
    default: {
      readdirSync: (dir: unknown) => {
        const text = String(dir)

        if (text.endsWith('config/creatures'))
          return ['castle.json', 'skip.txt']

        return ['spells.json', 'skip.txt']
      },
      readFileSync: (file: unknown) => {
        const text = String(file)

        if (text.endsWith('i18n-dictionary.json'))
          return JSON.stringify({ Chevalier: 'Knight' })

        if (text.endsWith('i18n-aliases.json'))
          return JSON.stringify({ Knight: 'Chevalier' })

        if (text.endsWith('h3-french.json')) {
          return JSON.stringify({
            'creatures.core.pikeman.name.singular': 'Piquier',
            'creatures.core.pikeman.name.plural': 'Pikemen',
            'heroClass.core.knight.name': 'Chevalier',
            'artifact.core.sword.name': 'Épée',
            'spell.core.fireball.name': 'Boule de feu',
          })
        }

        if (text.endsWith('castle.json')) {
          return JSON.stringify({ pikeman: { index: 0 }, ghost: { index: 99 } })
        }

        if (text.endsWith('heroClasses.json')) {
          return JSON.stringify({ knight: { index: 0 }, missing: { index: 9 } })
        }

        if (text.endsWith('artifacts.json')) {
          return JSON.stringify({ sword: { index: 0 }, missing: { index: 9 } })
        }

        if (text.endsWith('spells.json')) {
          return JSON.stringify({
            fireball: { index: 0 },
            missing: { index: 9 },
          })
        }

        return Buffer.from('lod')
      },
      writeFileSync: (target: unknown, body: string) =>
        writes.set(String(target), body),
    },
  }))

  await import('../../scripts/import-ui-native-texts.mjs')

  expect(logSpy).toHaveBeenCalled()
  expect([...writes.values()].some((val) => val.includes('Boule de feu'))).toBe(
    true,
  )
})

it('covers build-goonk-preview-focus bodyBounds, caching, baseline shift, error, and CLI', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const scriptPath = path.resolve(
    repoRoot,
    'scripts/build-goonk-preview-focus.mjs',
  )

  const runFocus = async ({ emptyImage = false, asCli = false } = {}) => {
    const writes: [string, string][] = []
    const imgData = emptyImage
      ? makeFakeRgbaBuffer(6, 6, [])
      : makeFakeRgbaBuffer(6, 6, [
          [0, 0, 2, 2],
          [5, 5, 5, 5],
        ])

    const fakeSharp = () => ({
      ensureAlpha: () => ({
        raw: () => ({
          toBuffer: async () => ({
            data: imgData,
            info: { width: 6, height: 6 },
          }),
        }),
      }),
    })

    vi.resetModules()
    vi.doMock('node:module', () => ({
      createRequire: () => () => fakeSharp,
    }))
    vi.doMock('node:fs', (): PreviewFiles => ({
      default: {
        readFileSync: (file) => {
          const text = String(file)

          if (text.endsWith('mobile-creature-focus.json')) {
            return JSON.stringify({
              'GOONK/UNIT1': {
                reference: [1, 1, 2, 2],
                origin: [10, 10],
                centers: {},
              },
            })
          }

          if (text.endsWith('creatures.json')) {
            return JSON.stringify({
              u1: { graphics: { animation: 'goonk/unit1' } },
              u2: { graphics: { animation: 'goonk/unit2' } },
              u3: { graphics: { animation: 'core/skip' } },
            })
          }

          if (text.endsWith('unit1.json')) {
            return JSON.stringify({
              sequences: [
                { group: 2, frames: ['f1.png', 'f1.png'] },
                { group: 12, frames: ['f1.png'] },
              ],
            })
          }

          return JSON.stringify({
            sequences: [{ group: 2, frames: ['f2.png'] }],
          })
        },
        writeFileSync: (target, body) => writes.push([String(target), body]),
      },
    }))
    process.argv = [originalArgv[0], asCli ? scriptPath : 'other.mjs']

    const mod = await import('../../scripts/build-goonk-preview-focus.mjs')

    return { mod, writes }
  }

  const { mod, writes } = await runFocus()
  const focus = await mod.buildGoonkPreviewFocus()

  const firstFocus = required(focus['GOONK/UNIT1'], 'first unit')

  expect(firstFocus.origin).toEqual([10, 10])
  expect(focus['GOONK/UNIT2']).toBeDefined()
  expect(writes).toHaveLength(1)

  const emptyRun = await runFocus({ emptyImage: true })

  await expect(emptyRun.mod.buildGoonkPreviewFocus()).rejects.toThrow(
    /Missing creature body/,
  )

  await runFocus({ asCli: true })

  expect(logSpy).toHaveBeenCalled()
})
