import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

import { required } from '../../src/browser/required-value.mts'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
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
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('covers check-comments analyzeComments, inventory, growth, and compareBaseline', async () => {
  const tmp = makeTempDir('goonk-cmt-inv-')

  const write = (rel: string, text: string): void => {
    const file = path.join(tmp, rel)

    nodeFs.mkdirSync(path.dirname(file), { recursive: true })
    nodeFs.writeFileSync(file, text)
  }

  write(
    'web/sample.tsx',
    '/* @license MIT\n*/\n// @ts-expect-error keep\n// narrative\n// narrative\nconst one: number = 1 // mixed\nexport const view = <div />\n',
  )
  write('work/browser-tests/clean.mjs', 'export const clean = 1\n')
  write('scripts/broken.mjs', 'const = ;\n')

  vi.resetModules()
  vi.doMock('node:child_process', () => ({
    execFileSync: (_cmd: string, args: readonly string[]) => {
      if (args.includes('ls-files')) {
        return 'web/sample.tsx\0work/browser-tests/clean.mjs\0scripts/broken.mjs\0README.md\0'
      }

      return 'a'.repeat(40) + '\n'
    },
  }))

  const mod = await import('../../scripts/check-comments.mjs')

  expect(mod.inScope('root.mjs')).toBe(true)
  expect(mod.inScope('other/skip.mjs')).toBe(false)

  const report = mod.inventory(tmp)

  expect(report.failures).toHaveLength(1)
  expect(report.metrics.comments).toBe(5)
  expect(report.metrics.protectedCandidateLines).toBeGreaterThan(0)
  expect(report.metrics.mixedLines).toBe(1)
  expect(
    mod.compareBaseline({ a: { h1: 2 } }, { a: { h1: 1, h2: 1 } }),
  ).toEqual({
    added: [{ file: 'a', fingerprint: 'h1', extra: 1 }],
    stale: [{ file: 'a', fingerprint: 'h2', extra: 1 }],
  })
})

function mockGitForComments(
  tmp: string,
  sha: string,
  getShowBehavior: () => string,
): void {
  vi.doMock('node:child_process', () => ({
    execFileSync: (_cmd: string, gitArgs: readonly string[]) => {
      if (gitArgs.includes('--show-toplevel')) return `${tmp}\n`

      if (gitArgs.includes('ls-files')) return 'web/a.mjs\0'

      if (gitArgs[0] === 'rev-parse') return `${sha}\n`

      if (gitArgs[0] === 'cat-file') return ''

      if (gitArgs[0] === 'show') {
        const mode = getShowBehavior()

        if (mode === 'missing') {
          const err: Error & { status?: number } = new Error('missing')

          err.status = 128

          throw err
        }

        if (mode === 'fatal') {
          const err: Error & { status?: number } = new Error('fatal')

          err.status = 2

          throw err
        }

        if (mode === 'smaller') {
          return JSON.stringify({ schema: 1, files: {}, failures: [] })
        }

        return nodeFs.readFileSync(
          path.join(tmp, 'docs/typescript-migration/comment-baseline.json'),
          'utf8',
        )
      }

      return ''
    },
  }))
}

it('covers check-comments main modes, --base validation, shrink, and CLI entrypoint', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const outSpy = vi
    .spyOn(process.stdout, 'write')
    .mockImplementation(() => true)
  const tmp = makeTempDir('goonk-cmt-main-')
  const fileA = path.join(tmp, 'web/a.mjs')

  nodeFs.mkdirSync(path.dirname(fileA), { recursive: true })
  nodeFs.writeFileSync(fileA, '// one\nexport const one = 1\n')

  const sha = 'b'.repeat(40)
  let showBehavior = 'ok'

  const loadCheck = async (args: string[] = []) => {
    vi.resetModules()
    mockGitForComments(tmp, sha, () => showBehavior)
    process.argv = [
      required(originalArgv[0], 'node executable'),
      path.resolve(repoRoot, 'scripts/check-comments.mjs'),
      ...args,
    ]

    return import('../../scripts/check-comments.mjs')
  }

  const mod = await loadCheck([])

  expect(process.exitCode).toBe(1)
  expect(
    mod.analyzeComments('// one\nexport const one: number\n', 'probe.d.mts')
      .metrics.comments,
  ).toBe(1)

  process.exitCode = undefined

  expect(() => mod.main(['bad'])).toThrow(/Use inventory/)

  mod.main(['inventory', '--root', tmp])

  expect(outSpy).toHaveBeenCalled()

  mod.main(['init', '--root', tmp])

  expect(() => mod.main(['init', '--root', tmp])).toThrow(/already exists/)

  mod.main(['check', '--root', tmp])
  mod.main(['check', '--base', sha])

  showBehavior = 'missing'
  mod.main(['check', '--root', tmp, '--base', sha])
  showBehavior = 'fatal'

  expect(() => mod.main(['check', '--root', tmp, '--base', sha])).toThrow(
    /fatal/,
  )

  showBehavior = 'smaller'

  expect(() => mod.main(['check', '--root', tmp, '--base', sha])).toThrow(
    /only shrink/,
  )
  expect(() => mod.main(['check', '--root', tmp, '--base', 'short'])).toThrow(
    /full Git SHA/,
  )

  nodeFs.writeFileSync(fileA, '// one\n// two\nexport const one = 1\n')

  expect(() => mod.main(['check', '--root', tmp])).toThrow(/forbidden/)

  nodeFs.writeFileSync(fileA, 'export const one = 1\n')

  expect(() => mod.main(['check', '--root', tmp])).toThrow(/Removed comments/)

  mod.main(['shrink', '--root', tmp])

  const baseFile = path.join(
    tmp,
    'docs/typescript-migration/comment-baseline.json',
  )

  nodeFs.writeFileSync(
    baseFile,
    JSON.stringify({ schema: 2, files: {}, failures: [] }),
  )

  expect(() => mod.main(['check', '--root', tmp])).toThrow(/Invalid baseline/)

  nodeFs.writeFileSync(fileA, 'const = ;\n')

  expect(() => mod.main(['check', '--root', tmp])).toThrow(/Unparsed files/)
  expect(logSpy).toHaveBeenCalled()
  expect(errSpy).toHaveBeenCalled()
})

it('covers dedupe-local-test-assets CLI flags, non-files, and concurrent mutation guards', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-dedupe-cli-')
  const payload = Buffer.from('same-payload-bytes')
  const hash = crypto.createHash('sha256').update(payload).digest('hex')

  for (const snap of ['release1', 'release2']) {
    const file = path.join(tmp, snap, 'assets/base', `${hash}.bin`)

    nodeFs.mkdirSync(path.dirname(file), { recursive: true })
    nodeFs.writeFileSync(file, payload)
  }

  const sym = path.join(tmp, 'release1/assets/link-entry')

  nodeFs.symlinkSync(path.join(tmp, 'release1/assets/base'), sym)
  nodeFs.mkdirSync(path.join(tmp, 'release1/web'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'release1/web/notes.txt'), 'skip')

  const reportFile = path.join(tmp, 'report.json')
  const scriptPath = path.resolve(
    repoRoot,
    'scripts/dedupe-local-test-assets.mjs',
  )

  const runCli = async (args: string[]) => {
    vi.resetModules()
    process.argv = [
      required(originalArgv[0], 'node executable'),
      scriptPath,
      ...args,
    ]

    return import('../../scripts/dedupe-local-test-assets.mjs')
  }

  await expect(runCli([])).rejects.toThrow(/Usage:/)

  await runCli([`--root=${tmp}`, `--report=${reportFile}`])

  expect(nodeFs.existsSync(reportFile)).toBe(true)

  await runCli([`--root=${tmp}`, '--apply', '--include-site-files'])

  expect(logSpy).toHaveBeenCalled()
})

it('covers dedupe-local-test-assets non-file and concurrent mutation guards', async () => {
  const payload = Buffer.from('same-payload-bytes')
  const hash = crypto.createHash('sha256').update(payload).digest('hex')

  const runMutationCase = async (mode: string) => {
    const dir = makeTempDir(`goonk-dedupe-${mode}-`)

    for (const snap of ['release1', 'release2']) {
      const file = path.join(dir, snap, 'assets/base', `${hash}.bin`)

      nodeFs.mkdirSync(path.dirname(file), { recursive: true })
      nodeFs.writeFileSync(file, payload)
    }

    const calls = new Map<string, number>()
    const realLstat = nodeFs.lstatSync.bind(nodeFs)

    vi.resetModules()
    vi.doMock('node:fs', () => ({
      default: {
        ...nodeFs,
        lstatSync: (target: nodeFs.PathLike) => {
          const stat = realLstat(target)
          const key = String(target)
          const count = (calls.get(key) || 0) + 1

          calls.set(key, count)

          if (mode === 'verify' && key.endsWith('.bin') && count === 2) {
            return {
              ...stat,
              isFile: () => true,
              isSymbolicLink: () => false,
              mtimeMs: stat.mtimeMs + 10,
            }
          }

          if (
            mode === 'canonical' &&
            key.includes('release1') &&
            key.endsWith('.bin') &&
            count === 3
          ) {
            return {
              ...stat,
              isFile: () => true,
              isSymbolicLink: () => false,
              mtimeMs: stat.mtimeMs + 10,
            }
          }

          if (
            mode === 'replace' &&
            key.includes('release2') &&
            key.endsWith('.bin') &&
            count === 3
          ) {
            return {
              ...stat,
              isFile: () => true,
              isSymbolicLink: () => false,
              mtimeMs: stat.mtimeMs + 10,
            }
          }

          if (mode === 'nonfile' && key.endsWith('.bin')) {
            return { ...stat, isFile: () => false, isSymbolicLink: () => false }
          }

          return stat
        },
      },
    }))
    process.argv = [required(originalArgv[0], 'node executable'), 'other.mjs']

    const mod = await import('../../scripts/dedupe-local-test-assets.mjs')

    return mod.dedupeLocalTestAssets(dir, { apply: true })
  }

  expect((await runMutationCase('nonfile')).checkedFiles).toBe(0)
  await expect(runMutationCase('verify')).rejects.toThrow(
    /changed during verification/,
  )
  await expect(runMutationCase('canonical')).rejects.toThrow(
    /Canonical asset changed/,
  )
  await expect(runMutationCase('replace')).rejects.toThrow(
    /changed before replacement/,
  )
})
