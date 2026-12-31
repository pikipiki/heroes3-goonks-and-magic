import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect } from 'vitest'

import type { SpawnSyncReturns } from 'node:child_process'

export const checkout = fileURLToPath(new URL('../..', import.meta.url))
const hash = (file: string): string =>
  createHash('sha256').update(readFileSync(file)).digest('hex')
export function put(root: string, path: string, text: string): void {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
export function fixture<Result>(run: (root: string) => Result): Result {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'wave3-contract-'))
  try {
    return run(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
export function copy(root: string, path: string): string {
  const target = join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(checkout, path), target)
  return target
}
function environment(root: string): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    HOME: root,
    TMPDIR: root,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
    GOONK_VISUAL_CACHE: join(root, 'cache'),
  }
}
export function git(root: string, ...args: string[]): string {
  const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: root,
    env: environment(root),
    encoding: 'utf8',
    timeout: 5000,
  })
  expect(result.status, result.stderr).toBe(0)
  return result.stdout.trim()
}
export function cli(
  root: string,
  path: string,
  args: readonly string[],
  entry = join(root, path),
  source = join(root, path),
  additionalSources: readonly string[] = [],
): SpawnSyncReturns<string> {
  const env = environment(root)
  const expected = hash(join(checkout, path))
  expect(hash(source)).toBe(expected)
  const capture = process.env.GOONK_CLI_V8_DIR
  if (capture) {
    mkdirSync(capture, { recursive: true })
    const invocation = mkdtempSync(join(resolve(capture), 'invocation-'))
    env.NODE_V8_COVERAGE = join(invocation, 'raw')
    mkdirSync(env.NODE_V8_COVERAGE)
    const files = (
      [
        [path, source],
        ...additionalSources.map<[string, string]>((item) => [
          item,
          join(root, item),
        ]),
      ] satisfies [string, string][]
    ).map(([projectPath, fixture]) => {
      const sha256 = hash(join(checkout, projectPath))
      expect(hash(fixture)).toBe(sha256)
      const snapshotPath = `sources/${projectPath}`
      const snapshot = join(invocation, snapshotPath)
      mkdirSync(dirname(snapshot), { recursive: true })
      copyFileSync(fixture, snapshot)
      expect(hash(snapshot)).toBe(sha256)
      return {
        projectPath,
        fixtureUrl: pathToFileURL(realpathSync(fixture)).href,
        sha256,
        snapshotPath,
      }
    })
    writeFileSync(
      join(invocation, 'source-map.json'),
      JSON.stringify({
        version: 1,
        files,
        ignored: [],
      }),
    )
  }
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout: 15000,
  })
  expect(result.error).toBeUndefined()
  expect(hash(source)).toBe(expected)
  return result
}
