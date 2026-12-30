import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { required } from '../../src/browser/required-value.mts'
import { cacheRoot, git, resolveBase } from './visual/workspace.mjs'

const originalCache = process.env.GOONK_VISUAL_CACHE
const dirs: string[] = []

afterEach(() => {
  if (originalCache === undefined) delete process.env.GOONK_VISUAL_CACHE
  else process.env.GOONK_VISUAL_CACHE = originalCache

  while (dirs.length)
    rmSync(required(dirs.pop(), 'temporary workspace directory'), {
      recursive: true,
      force: true,
    })
})

function makeRepo(branch = 'main'): {
  dir: string
  run: (...args: string[]) => Buffer
} {
  const dir = mkdtempSync(join(tmpdir(), 'goonk-ws-'))

  dirs.push(dir)

  const run: (...args: string[]) => Buffer = (...args) =>
    execFileSync('git', args, { cwd: dir })

  run('init', '--quiet', `--initial-branch=${branch}`)
  run('config', 'user.email', 'test@example.com')
  run('config', 'user.name', 'Test')
  run('config', 'commit.gpgsign', 'false')
  run('config', 'tag.gpgsign', 'false')

  return { dir, run }
}

describe('cacheRoot', () => {
  it('uses GOONK_VISUAL_CACHE when set', () => {
    process.env.GOONK_VISUAL_CACHE = '/tmp/goonk-custom-cache'

    expect(cacheRoot()).toBe('/tmp/goonk-custom-cache')
  })

  it('falls back to ~/.cache/goonk-visual', () => {
    delete process.env.GOONK_VISUAL_CACHE

    expect(cacheRoot()).toBe(join(homedir(), '.cache', 'goonk-visual'))
  })
})

describe('git', () => {
  it('returns trimmed stdout of the git command', () => {
    const { dir } = makeRepo()

    expect(git(dir, 'rev-parse', '--show-toplevel')).toBe(dir)
    expect(git(dir, 'rev-parse', '--is-inside-work-tree')).toBe('true')
  })

  it('throws for an unknown revision', () => {
    const { dir } = makeRepo()

    expect(() => git(dir, 'rev-parse', 'does-not-exist')).toThrow()
  })
})

describe('resolveBase with explicit ref', () => {
  it('resolves a commit ref to its full sha and keeps the source', () => {
    const { dir } = makeRepo()

    const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], {
      cwd: dir,
      input: 'hello\n',
      encoding: 'utf8',
    }).trim()
    const tree = execFileSync('git', ['mktree'], {
      cwd: dir,
      input: `100644 blob ${blob}\tfile.txt\n`,
      encoding: 'utf8',
    }).trim()
    const sha = execFileSync('git', ['commit-tree', tree, '-m', 'init'], {
      cwd: dir,
      encoding: 'utf8',
    }).trim()
    const short = sha.slice(0, 8)

    expect(resolveBase(dir, short)).toEqual({ sha, source: short })
  })

  it('resolves HEAD^{commit} for a symbolic ref', () => {
    const { dir, run } = makeRepo()
    const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], {
      cwd: dir,
      input: 'x\n',
      encoding: 'utf8',
    }).trim()
    const tree = execFileSync('git', ['mktree'], {
      cwd: dir,
      input: `100644 blob ${blob}\tf\n`,
      encoding: 'utf8',
    }).trim()
    const first = execFileSync('git', ['commit-tree', tree, '-m', 'one'], {
      cwd: dir,
      encoding: 'utf8',
    }).trim()
    const second = execFileSync(
      'git',
      ['commit-tree', tree, '-p', first, '-m', 'two'],
      {
        cwd: dir,
        encoding: 'utf8',
      },
    ).trim()

    run('update-ref', 'refs/heads/main', second)

    expect(resolveBase(dir, 'main')).toEqual({ sha: second, source: 'main' })
  })

  it('throws when the requested explicit ref is unknown', () => {
    const { dir } = makeRepo()

    expect(() => resolveBase(dir, 'missing-ref')).toThrow()
  })
})
