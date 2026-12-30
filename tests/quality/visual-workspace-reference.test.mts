import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, delimiter } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  captureFingerprint,
  prepareReference,
  resolveBase,
} from './visual/workspace.mjs'

let temp: string, root: string, cache: string, sha: string, commandLog: string

const quietGit: (...args: string[]) => string = (...args) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd: root, encoding: 'utf8' },
  ).trim()

function put(
  relative: string,
  text: string,
  base = root,
  mode = 0o644,
): string {
  const path = join(base, relative)

  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text, { mode })

  return path
}

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), 'workspace-contract-'))
  root = join(temp, 'repo')
  cache = join(temp, 'cache')
  commandLog = join(temp, 'npm.log')
  mkdirSync(root)
  quietGit('init', '-q', '--initial-branch=main')
  put('package.json', '{"name":"fixture","version":"1.0.0"}\n')
  put('package-lock.json', '{"name":"fixture","lockfileVersion":3}\n')
  put('scripts/build-ui.mjs', 'export const fixture = true\n')
  put('src/placeholder.txt', 'source fixture\n')
  put('web/placeholder.txt', 'public fixture\n')
  put('tests/quality/package.json', '{"name":"quality-fixture"}\n')
  quietGit('add', '.')
  quietGit('commit', '-qm', 'generic fixture')
  sha = quietGit('rev-parse', 'HEAD')
  quietGit('remote', 'add', 'origin', 'https://github.com/example/fixture.git')
  quietGit('update-ref', 'refs/remotes/origin/main', sha)
  mkdirSync(join(root, 'node_modules'))

  const bin = join(temp, 'bin')

  put(
    'gh',
    '#!/bin/sh\nprintf "%s\\n" "$FIXTURE_GH_SHA"\nexit "${FIXTURE_GH_STATUS:-0}"\n',
    bin,
    0o755,
  )
  put(
    'npm',
    '#!/bin/sh\nprintf "%s\\n" "$*" >> "$FIXTURE_NPM_LOG"\ncase "$*" in\n  "ci --ignore-scripts") exit "${FIXTURE_INSTALL_STATUS:-0}" ;;\n  "run build:ui") exit "${FIXTURE_BUILD_STATUS:-0}" ;;\n  *) exit 99 ;;\nesac\n',
    bin,
    0o755,
  )
  put(
    'pnpm',
    '#!/bin/sh\nprintf "pnpm %s\\n" "$*" >> "$FIXTURE_NPM_LOG"\ncase "$*" in\n  "install --frozen-lockfile --ignore-scripts") exit "${FIXTURE_INSTALL_STATUS:-0}" ;;\n  "run build:ui") exit "${FIXTURE_BUILD_STATUS:-0}" ;;\n  *) exit 99 ;;\nesac\n',
    bin,
    0o755,
  )
  vi.stubEnv('PATH', `${bin}${delimiter}${process.env.PATH}`)
  vi.stubEnv('GOONK_VISUAL_CACHE', cache)
  vi.stubEnv('FIXTURE_NPM_LOG', commandLog)
  vi.stubEnv('FIXTURE_GH_SHA', sha)
  vi.stubEnv('FIXTURE_GH_STATUS', '0')
  vi.stubEnv('FIXTURE_INSTALL_STATUS', '0')
  vi.stubEnv('FIXTURE_BUILD_STATUS', '0')
})

afterEach(() => {
  vi.unstubAllEnvs()

  if (temp) rmSync(temp, { recursive: true, force: true })
})

it('uses a deployed commit only when locally available, otherwise falls back', () => {
  expect(resolveBase(root)).toEqual({
    sha,
    source: 'dernier déploiement Pages réussi',
  })

  vi.stubEnv('FIXTURE_GH_SHA', 'a'.repeat(40))

  expect(resolveBase(root)).toEqual({
    sha,
    source: 'origin/main (gh indisponible ou commit absent)',
  })

  vi.stubEnv('FIXTURE_GH_STATUS', '1')

  expect(resolveBase(root).sha).toBe(sha)

  vi.stubEnv('FIXTURE_GH_STATUS', '0')
  vi.stubEnv('FIXTURE_GH_SHA', '')

  expect(resolveBase(root).sha).toBe(sha)
})

it('hashes versions and source contents deterministically, independent of set order', () => {
  put('node_modules/playwright-core/package.json', '{"version":"1.2.3"}')
  put(
    'tests/quality/node_modules/playwright/package.json',
    '{"version":"4.5.6"}',
  )

  const files: [string, string] = ['src/placeholder.txt', 'web/placeholder.txt']
  const first = captureFingerprint(root, { full: new Set(files) })

  expect(first).toMatch(
    new RegExp(
      `^${process.platform}-${process.arch}-pw1\\.2\\.3-4\\.5\\.6-[a-f0-9]{12}$`,
    ),
  )
  expect(
    captureFingerprint(root, { full: new Set([...files].reverse()) }),
  ).toBe(first)

  put(files[0], 'changed fixture\n')

  expect(captureFingerprint(root, { full: new Set(files) })).not.toBe(first)
})

it('archives relocated browser modules and the reference TypeScript build', () => {
  const output = 'generated/web/example.mjs'
  const moduleSource = 'export const fixture = true\n'
  const buildFiles = [
    'scripts/build-ui-cli.mts',
    'scripts/build-ui.mts',
    'scripts/build-ui-output.d.mts',
  ]

  put(output, moduleSource)

  for (const file of buildFiles) {
    put(file, 'export {}\n')
  }

  quietGit('add', output, ...buildFiles)

  quietGit('commit', '-qm', 'relocated browser output and TypeScript build')

  const revision = quietGit('rev-parse', 'HEAD')
  const directory = prepareReference(root, revision, () => {})

  expect(readFileSync(join(directory, output), 'utf8')).toBe(moduleSource)
  expect(existsSync(join(directory, 'web/example.mjs'))).toBe(false)
  expect(existsSync(join(directory, 'scripts/build-ui.mjs'))).toBe(false)

  for (const file of buildFiles) {
    expect(readFileSync(join(directory, file), 'utf8')).toBe('export {}\n')
  }
})

it('archives a clean fixture, shares equal-lock dependencies, and reuses a ready reference', () => {
  const messages: string[] = []
  const path = prepareReference(root, sha, (message) => messages.push(message))

  expect(path).toBe(join(cache, 'reference', sha))
  expect(readFileSync(join(path, 'src/placeholder.txt'), 'utf8')).toBe(
    'source fixture\n',
  )
  expect(readlinkSync(join(path, 'node_modules'))).toBe(
    join(root, 'node_modules'),
  )
  expect(existsSync(join(path, '.ready'))).toBe(true)
  expect(readFileSync(commandLog, 'utf8')).toBe('run build:ui\n')
  expect(messages).toHaveLength(1)
  expect(
    prepareReference(root, sha, () => {
      throw Error('ready fixture must not rebuild')
    }),
  ).toBe(path)
  expect(prepareReference(root, sha)).toBe(path)
  expect(readFileSync(commandLog, 'utf8')).toBe('run build:ui\n')
})

it('uses the controlled installer with a changed lock and rejects installation failure', () => {
  put('package-lock.json', '{"name":"changed"}\n')

  const path = join(cache, 'reference', sha)

  vi.stubEnv('FIXTURE_INSTALL_STATUS', '1')

  expect(() => prepareReference(root, sha, () => {})).toThrow(
    'Installation de la référence a échoué',
  )
  expect(existsSync(join(path, '.ready'))).toBe(false)

  vi.stubEnv('FIXTURE_INSTALL_STATUS', '0')

  expect(prepareReference(root, sha, () => {})).toBe(path)
  expect(readFileSync(commandLog, 'utf8')).toBe(
    'ci --ignore-scripts\nci --ignore-scripts\nrun build:ui\n',
  )
  expect(existsSync(join(path, '.ready'))).toBe(true)
})

it('does not mark a failed archive or failed controlled build ready', () => {
  expect(() => prepareReference(root, 'invalid-fixture-ref', () => {})).toThrow(
    /git archive/,
  )
  expect(
    existsSync(join(cache, 'reference', 'invalid-fixture-ref', '.ready')),
  ).toBe(false)

  vi.stubEnv('FIXTURE_BUILD_STATUS', '1')

  expect(() => prepareReference(root, sha, () => {})).toThrow(
    'build:ui de la référence a échoué',
  )
  expect(existsSync(join(cache, 'reference', sha, '.ready'))).toBe(false)
})

function commitPnpm(): string {
  rmSync(join(root, 'package-lock.json'))
  put('pnpm-lock.yaml', 'lockfileVersion: "9.0"\n')
  put('pnpm-workspace.yaml', 'nodeLinker: hoisted\n')
  quietGit('add', '.')
  quietGit('commit', '-qm', 'pnpm synthetic fixture')

  return quietGit('rev-parse', 'HEAD')
}

it('uses pinned pnpm commands for a pnpm reference and reuses matching dependencies', () => {
  const target = commitPnpm()
  const path = prepareReference(root, target, () => {})

  expect(readlinkSync(join(path, 'node_modules'))).toBe(
    join(root, 'node_modules'),
  )
  expect(readFileSync(commandLog, 'utf8')).toBe('pnpm run build:ui\n')
  expect(existsSync(join(path, '.ready'))).toBe(true)
})

it.each([
  'changed-lock',
  'changed-workspace',
  'missing-workspace',
  'missing-lock',
])('installs rather than sharing pnpm dependencies with %s', (change) => {
  const target = commitPnpm()

  if (change === 'changed-lock') put('pnpm-lock.yaml', 'changed\n')

  if (change === 'changed-workspace') put('pnpm-workspace.yaml', 'changed\n')

  if (change === 'missing-workspace') rmSync(join(root, 'pnpm-workspace.yaml'))

  if (change === 'missing-lock') rmSync(join(root, 'pnpm-lock.yaml'))

  const path = prepareReference(root, target, () => {})

  expect(readFileSync(commandLog, 'utf8')).toBe(
    'pnpm install --frozen-lockfile --ignore-scripts\npnpm run build:ui\n',
  )
  expect(existsSync(join(path, '.ready'))).toBe(true)
})

it('installs an historical npm reference after the current checkout moves to pnpm', () => {
  commitPnpm()

  const path = prepareReference(root, sha, () => {})

  expect(readFileSync(commandLog, 'utf8')).toBe(
    'ci --ignore-scripts\nrun build:ui\n',
  )
  expect(existsSync(join(path, '.ready'))).toBe(true)
})
