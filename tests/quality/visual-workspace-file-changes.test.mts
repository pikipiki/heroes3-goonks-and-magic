import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { fileChanges } from './visual/workspace.mjs'

const gitArgs = [
  '-c',
  'user.name=Characterization',
  '-c',
  'user.email=characterization@example.invalid',
  '-c',
  'commit.gpgsign=false',
]

let root: string
let first: string
let second: string

function git(...args: string[]): string {
  return execFileSync('git', [...gitArgs, ...args], {
    cwd: root,
    encoding: 'utf8',
  }).trim()
}

function write(path: string, text: string): void {
  const target = join(root, path)

  mkdirSync(join(target, '..'), { recursive: true })
  writeFileSync(target, text)
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'goonk-workspace-file-changes-'))
  git('init', '-q')
  write('kept.txt', 'same\n')
  write('removed.txt', 'before removal\n')
  write('changed.txt', 'before\n')
  git('add', '.')
  git('commit', '-q', '-m', 'first')
  first = git('rev-parse', 'HEAD')

  write('changed.txt', 'after\n')
  write('added.txt', 'new file\n')
  git('rm', '-q', 'removed.txt')
  write('untracked.txt', 'not staged\n')
  git('add', 'changed.txt', 'added.txt')
  git('commit', '-q', '-m', 'second')
  second = git('rev-parse', 'HEAD')
})

afterAll(() => {
  if (root) rmSync(root, { recursive: true, force: true })
})

describe('fileChanges working tree mode', () => {
  it('reports before and after text for committed and untracked changes', () => {
    const changes = fileChanges(root, first)

    expect(changes).toEqual([
      { path: 'added.txt', before: null, after: 'new file\n' },
      { path: 'changed.txt', before: 'before\n', after: 'after\n' },
      { path: 'removed.txt', before: 'before removal\n', after: null },
      { path: 'untracked.txt', before: null, after: 'not staged\n' },
    ])
  })

  it('excludes unchanged files', () => {
    const paths = fileChanges(root, first).map((change) => change.path)

    expect(paths).not.toContain('kept.txt')
  })
})

describe('fileChanges explicit target commit mode', () => {
  it('reads blobs from the target commit rather than the working tree', () => {
    const changes = fileChanges(root, first, second)

    expect(changes).toEqual([
      { path: 'added.txt', before: null, after: 'new file\n' },
      { path: 'changed.txt', before: 'before\n', after: 'after\n' },
      { path: 'removed.txt', before: 'before removal\n', after: null },
    ])
  })

  it('omits untracked files when a target commit is given', () => {
    const paths = fileChanges(root, first, second).map((change) => change.path)

    expect(paths).not.toContain('untracked.txt')
  })

  it('returns an empty list for identical commits', () => {
    expect(fileChanges(root, second, second)).toEqual([])
  })
})
