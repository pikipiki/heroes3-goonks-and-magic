import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { z } from 'zod'
import type {
  CaptureInputs,
  FileChange,
  ReferenceLog,
  Revision,
} from './workspace.types.mts'

const PACKAGE = z.object({ version: z.string() })

export function cacheRoot(): string {
  return (
    process.env.GOONK_VISUAL_CACHE ?? join(homedir(), '.cache', 'goonk-visual')
  )
}

export function git(root: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function gitShow(root: string, sha: string, path: string): string | null {
  const result = spawnSync('git', ['show', `${sha}:${path}`], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })

  return result.status === 0 ? result.stdout : null
}

export function resolveBase(root: string, requested?: string | null): Revision {
  if (requested)
    return {
      sha: git(root, 'rev-parse', `${requested}^{commit}`),
      source: requested,
    }

  const repository = git(root, 'remote', 'get-url', 'origin')
    .replace(/^.*github\.com[:/]/, '')
    .replace(/\.git$/, '')
  const ghRun = spawnSync(
    'gh',
    [
      'run',
      'list',
      '--repo',
      repository,
      '--workflow',
      'pages.yml',
      '--branch',
      'main',
      '--status',
      'success',
      '--limit',
      '1',
      '--json',
      'headSha',
      '--jq',
      '.[0].headSha',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  const deployed = ghRun.status === 0 ? ghRun.stdout.trim() : ''
  if (
    deployed &&
    spawnSync('git', ['cat-file', '-e', `${deployed}^{commit}`], { cwd: root })
      .status === 0
  ) {
    return { sha: deployed, source: 'dernier déploiement Pages réussi' }
  }

  return {
    sha: git(root, 'rev-parse', 'origin/main'),
    source: 'origin/main (gh indisponible ou commit absent)',
  }
}

export function captureFingerprint(
  root: string,
  tooling: CaptureInputs,
): string {
  const require = createRequire(join(root, 'package.json'))
  const versions = [
    PACKAGE.parse(require('playwright-core/package.json')).version,
    PACKAGE.parse(
      createRequire(join(root, 'tests/quality/package.json'))(
        'playwright/package.json',
      ),
    ).version,
  ]
  const hash = createHash('sha256')
  for (const file of [...tooling.full].sort()) {
    hash.update(file)
    hash.update(readFileSync(join(root, file)))
  }

  return `${process.platform}-${process.arch}-pw${versions.join('-')}-${hash.digest('hex').slice(0, 12)}`
}

function workingTreeFile(root: string, path: string): string | null {
  return existsSync(join(root, path))
    ? readFileSync(join(root, path), 'utf8')
    : null
}

export function fileChanges(
  root: string,
  from: string,
  target: string | null = null,
): FileChange[] {
  const names = target
    ? git(root, 'diff', '--name-only', '--no-renames', from, target)
    : [
        git(root, 'diff', '--name-only', '--no-renames', from),
        git(root, 'ls-files', '--others', '--exclude-standard'),
      ].join('\n')
  const paths = [...new Set(names.split('\n').filter(Boolean))]

  return paths.map((path) => ({
    path,
    before: gitShow(root, from, path),
    after: target ? gitShow(root, target, path) : workingTreeFile(root, path),
  }))
}

export function prepareReference(
  root: string,
  sha: string,
  log: ReferenceLog = console.log,
): string {
  const directory = join(cacheRoot(), 'reference', sha)
  if (existsSync(join(directory, '.ready'))) return directory

  rmSync(directory, { recursive: true, force: true })
  mkdirSync(directory, { recursive: true })
  log(`Préparation de la référence ${sha.slice(0, 10)} dans ${directory}`)
  const referenceUsesPnpm = gitShow(root, sha, 'pnpm-lock.yaml') !== null
  const lockFiles = referenceUsesPnpm
    ? 'pnpm-lock.yaml pnpm-workspace.yaml'
    : 'package-lock.json'
  const lockName = referenceUsesPnpm ? 'pnpm-lock.yaml' : 'package-lock.json'
  const manager = referenceUsesPnpm ? 'pnpm' : 'npm'
  const generated = gitShow(root, sha, 'generated/web')
  const sources =
    generated === null
      ? 'src web tests/quality'
      : 'src web tests/quality generated/web'
  const sourceBuild = gitShow(root, sha, 'scripts/build-ui-cli.mts')
  const buildFiles =
    sourceBuild === null
      ? 'scripts/build-ui.mjs'
      : 'scripts/build-ui-cli.mts scripts/build-ui.mts scripts/build-ui-output.d.mts'
  const archive = spawnSync(
    'bash',
    [
      '-o',
      'pipefail',
      '-c',
      `git archive "${sha}" package.json ${lockFiles} ${buildFiles} ${sources} | tar -xf - -C "${directory}"`,
    ],
    { cwd: root, stdio: 'inherit' },
  )
  if (archive.status !== 0) throw new Error(`git archive ${sha} a échoué`)

  const sameLock =
    existsSync(join(root, lockName)) &&
    readFileSync(join(root, lockName), 'utf8') ===
      readFileSync(join(directory, lockName), 'utf8') &&
    (!referenceUsesPnpm ||
      (existsSync(join(root, 'pnpm-workspace.yaml')) &&
        readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8') ===
          readFileSync(join(directory, 'pnpm-workspace.yaml'), 'utf8')))
  if (sameLock) {
    symlinkSync(join(root, 'node_modules'), join(directory, 'node_modules'))
  } else {
    const install = spawnSync(
      manager,
      referenceUsesPnpm
        ? ['install', '--frozen-lockfile', '--ignore-scripts']
        : ['ci', '--ignore-scripts'],
      {
        cwd: directory,
        stdio: 'inherit',
      },
    )
    if (install.status !== 0)
      throw new Error('Installation de la référence a échoué')
  }

  const build = spawnSync(manager, ['run', 'build:ui'], {
    cwd: directory,
    stdio: 'inherit',
  })
  if (build.status !== 0) throw new Error('build:ui de la référence a échoué')

  writeFileSync(join(directory, '.ready'), new Date().toISOString())

  return directory
}
