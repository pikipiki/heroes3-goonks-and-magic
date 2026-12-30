import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'

const script = fileURLToPath(
  new URL('../../scripts/check-migration-handover.mjs', import.meta.url),
)
const entryPath = 'MIGRATION_TYPESCRIPT.md'
const lotDirectory = 'docs/typescript-migration/lots'
const lotPath = `${lotDirectory}/P01-01b.md`
let repository: string

function git(...argumentsList: string[]): void {
  execFileSync('git', argumentsList, { cwd: repository, stdio: 'pipe' })
}

function write(path: string, content: string): void {
  writeFileSync(join(repository, path), content)
}

function updateEntry(linkPath = lotPath): void {
  write(entryPath, `| Dernier relais | [Lot](${linkPath}) |\n`)
}

function checkHandover(): { status: number | null; message: string } {
  const result = spawnSync(process.execPath, [script], {
    cwd: repository,
    encoding: 'utf8',
  })

  return { status: result.status, message: result.stderr }
}

beforeEach(() => {
  repository = mkdtempSync(join(tmpdir(), 'goonk-handover-'))
  git('init', '--quiet')
  mkdirSync(join(repository, lotDirectory), { recursive: true })
})

afterEach(() => {
  rmSync(repository, { recursive: true, force: true })
})

describe('migration handover before committing', () => {
  test('rejects a worktree update to an entry that is missing from the index', () => {
    updateEntry()

    expect(checkHandover()).toMatchObject<{ status: number; message: unknown }>(
      { status: 1, message: expect.stringContaining(entryPath) },
    )
  })

  test('rejects an entry with no staged update to its linked lot', () => {
    updateEntry()
    write(lotPath, 'Tests exécutés et prochaine action\n')
    git('add', entryPath)

    expect(checkHandover()).toMatchObject<{ status: number; message: unknown }>(
      { status: 1, message: expect.stringContaining('fiche') },
    )
  })

  test('rejects an entry that links to a different lot', () => {
    updateEntry(`${lotDirectory}/P01-01a.md`)
    write(lotPath, 'Tests exécutés et prochaine action\n')
    git('add', entryPath, lotPath)

    expect(checkHandover()).toMatchObject<{ status: number; message: unknown }>(
      { status: 1, message: expect.stringContaining('fiche') },
    )
  })

  test('rejects copying the entry over the staged handover history', () => {
    const entry = `# Common migration entry\n\n| Dernier relais | [Lot](${lotPath}) |\n`

    write(entryPath, entry)
    write(lotPath, entry + '\n## Latest checkpoint\n')
    git('add', entryPath, lotPath)
    write(lotPath, '# Lot history\n\nTests exécutés et prochaine action\n')

    expect(checkHandover()).toMatchObject<{ status: number; message: unknown }>(
      {
        status: 1,
        message: expect.stringContaining(lotPath),
      },
    )
  })

  test('accepts the entry and its linked lot from the index', () => {
    updateEntry()
    write(lotPath, 'Tests exécutés et prochaine action\n')
    git('add', entryPath, lotPath)
    updateEntry(`${lotDirectory}/P01-01a.md`)

    expect(checkHandover()).toEqual({ status: 0, message: '' })
  })
})
