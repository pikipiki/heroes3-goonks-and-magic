import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const temporaryDirs: string[] = []
const originalArgv = process.argv

function makeTempDir(prefix: string): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  vi.resetModules()
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.doUnmock('../../scripts/cpp-comment-ratchet.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('covers check-cpp-comments CLI baseline, valid/missing/invalid base, write and error paths', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-cpp-cmt-')

  nodeFs.mkdirSync(path.join(tmp, 'work/vcmi-wasm/lib/era'), {
    recursive: true,
  })
  nodeFs.writeFileSync(
    path.join(tmp, 'work/vcmi-wasm/lib/era/a.cpp'),
    '// comment\nint value = 1;\n',
  )

  const basePath = 'docs/typescript-migration/cpp-comment-baseline.json'

  nodeFs.mkdirSync(path.dirname(path.join(tmp, basePath)), { recursive: true })

  const runCli = async (
    args: string[],
    showImpl: () => string,
    writeNow = false,
  ) => {
    process.exitCode = undefined
    vi.resetModules()
    vi.doMock('node:child_process', () => ({
      execFileSync: (_cmd: string, gitArgs: string[]) => {
        if (gitArgs[0] === 'rev-parse') return `${tmp}\n`

        if (gitArgs.includes('ls-files'))
          return 'work/vcmi-wasm/lib/era/a.cpp\0'

        return showImpl()
      },
    }))
    vi.doMock('../../scripts/cpp-comment-ratchet.mjs', () => ({
      cppCommentBaselinePath: basePath,
      inventoryCppComments: (
        names: [string, ...string[]],
        read: (file: string) => string,
      ) => {
        read(names[0])

        return { total: 1 }
      },
      runCppCommentRatchet: ({
        writeBaseline,
        log,
        report,
      }: {
        writeBaseline: (report: unknown) => void
        log: (message: string) => void
        report: unknown
      }) => {
        if (writeNow) writeBaseline(report)

        log('ok')
      },
    }))
    process.argv = [
      required(originalArgv[0], 'runtime path'),
      'check-cpp-comments.mts',
      ...args,
    ]
    await import('../../scripts/check-cpp-comments.mts')
  }

  await runCli(['check'], () => '{}', true)

  expect(nodeFs.existsSync(path.join(tmp, basePath))).toBe(true)

  const sha = 'a'.repeat(40)

  await runCli(['check', '--base', sha], () => '{"total":1}')
  await runCli(['check', '--base', sha], () => {
    throw new Error('no git blob')
  })
  await runCli(['check', '--base', 'short'], () => '{}')

  expect(process.exitCode).toBe(1)
  expect(logSpy).toHaveBeenCalled()
  expect(errSpy).toHaveBeenCalledWith('Base must be a full Git SHA.')
})

it('covers build-goonk-hero-portraits merge, translations, and missing artwork error', async () => {
  const writes: [string, string][] = []

  const runHeroPortraits = async (artName: string) => {
    vi.resetModules()
    vi.doMock('node:fs', () => ({
      default: {
        readFileSync: (url: URL | string) => {
          const text = String(url)

          if (text.endsWith('mod.json')) {
            return JSON.stringify({
              heroes: ['h1.json', 'h2.json'],
              french: { translations: ['fr.json'] },
            })
          }

          if (text.endsWith('h1.json')) {
            return JSON.stringify({
              hero1: {
                images: { large: `goonk/${artName}-large.png` },
                texts: { name: 'Hero EN' },
              },
            })
          }

          if (text.endsWith('h2.json')) {
            return JSON.stringify({ hero1: { texts: { bio: 'x' } } })
          }

          return JSON.stringify({ 'hero.goonk.hero1.name': 'Héros FR' })
        },
        writeFileSync: (target: URL | string, body: string) =>
          writes.push([String(target), body]),
      },
    }))
    await import('../../scripts/build-goonk-hero-portraits.mjs')
  }

  await runHeroPortraits('pink')

  if (writes[0] === undefined) {
    throw new Error('Missing portrait mapping')
  }

  expect(writes[0][1]).toContain('"Héros FR": "goonk:paingpaing"')
  await expect(runHeroPortraits('unknown')).rejects.toThrow(/Missing HD hero/)
})

it('covers localize-goonk with fresh and existing French translation files', async () => {
  const runLocalize = async (hasFrench: boolean, hasTranslations: boolean) => {
    const out = new Map<string, string>()

    vi.resetModules()
    vi.doMock('node:fs', () => ({
      default: {
        mkdirSync: vi.fn(),
        readFileSync: (url: URL | string) => {
          const text = String(url)

          if (text.endsWith('i18n-dictionary.json')) {
            return JSON.stringify({
              'La gros maille maille': 'Big Maille Maille',
            })
          }

          if (text.endsWith('i18n-aliases.json')) return '{}'

          if (text.endsWith('french.json')) {
            if (!hasFrench) throw new Error('missing')

            return '{}'
          }

          if (text.endsWith('creatures.json')) {
            return JSON.stringify({
              c1: {
                name: { singular: 'La gros maille maille', plural: 123 },
                description: 'Same',
              },
            })
          }

          if (text.endsWith('faction.json')) {
            return JSON.stringify({
              goonk: {
                name: 'Goonk',
                description: 'Desc',
                town: {
                  names: ['Town'],
                  buildings: {
                    b1: { name: 'Hall', description: 'Main' },
                    b2: null,
                  },
                },
              },
            })
          }

          if (text.endsWith('heroes.json')) {
            return JSON.stringify({
              h1: {
                texts: {
                  name: 'H1',
                  biography: 'Bio',
                  specialty: { name: 'S', description: 'D', tooltip: 'T' },
                },
              },
            })
          }

          return JSON.stringify({
            french: hasTranslations ? { translations: ['a.json'] } : undefined,
          })
        },
        writeFileSync: (target: URL | string, body: string) =>
          out.set(String(target), body),
      },
    }))
    await import('../../scripts/localize-goonk.mjs')

    return out
  }

  const first = await runLocalize(false, false)
  const second = await runLocalize(true, true)

  expect(
    [...first.values()].some((val) => val.includes('La grosse maille')),
  ).toBe(true)
  expect(second.size).toBeGreaterThan(0)
})
