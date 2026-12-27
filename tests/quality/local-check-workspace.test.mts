import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  statfsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  assertLocalCheckSpace,
  runLocalCheck,
} from './local-check-workspace.mts'

const RUNNER = fileURLToPath(
  new URL('./local-check-workspace.mts', import.meta.url),
)
const CHECKOUT = 'checkout'
const FILE_NAME = 'tracked.txt'
const EXIT_FAILURE = 7
const TERMINATED = 143
const IMPOSSIBLE_FLOOR = '1000000000'

let fixture = ''
let repository = ''
let scratchRoot = ''

function runGit(args: readonly string[]): string {
  return execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim()
}

function heldCopies(): string[] {
  return readdirSync(scratchRoot).filter((entry) =>
    entry.startsWith('goonk-check-'),
  )
}

beforeEach(() => {
  fixture = mkdtempSync(join(tmpdir(), 'goonk-check-fixture-'))
  repository = join(fixture, 'repository')
  scratchRoot = join(fixture, 'scratch')
  mkdirSync(repository)
  mkdirSync(scratchRoot)
  vi.stubEnv('GOONK_CHECK_MIN_FREE_GIB', '1')
  runGit(['init', '--quiet'])
  runGit(['config', 'user.name', 'Local Check Fixture'])
  runGit(['config', 'user.email', 'local-check@example.invalid'])
  writeFileSync(join(repository, FILE_NAME), 'original\n')
  runGit(['add', FILE_NAME])
  runGit(['commit', '--quiet', '-m', 'Create local check fixture'])
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(fixture, { recursive: true, force: true })
})

it('removes its own checkout after a successful or failed check', async () => {
  for (const status of [0, EXIT_FAILURE]) {
    const args = [
      'HEAD',
      '--',
      process.execPath,
      '-e',
      `process.exit(${status})`,
    ]

    await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(
      status,
    )
  }

  expect(heldCopies()).toEqual([])
  expect(
    runGit(['worktree', 'list', '--porcelain']).match(/^worktree /gmu),
  ).toHaveLength(1)
})

it('keeps new files and leaves the original checkout untouched', async () => {
  const args = [
    'HEAD',
    '--',
    process.execPath,
    '-e',
    "require('node:fs').writeFileSync('new-file.txt', 'keep this')",
  ]

  await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(0)

  const [retained] = heldCopies()

  expect(existsSync(join(repository, 'new-file.txt'))).toBe(false)
  expect(
    existsSync(join(scratchRoot, retained ?? '', CHECKOUT, 'new-file.txt')),
  ).toBe(true)
})

it('keeps a new local commit even when the checkout is clean', async () => {
  const args = [
    'HEAD',
    '--',
    'git',
    'commit',
    '--allow-empty',
    '--quiet',
    '-m',
    'Keep this commit',
  ]

  await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(0)
  expect(heldCopies()).toHaveLength(1)
  expect(runGit(['log', '-1', '--format=%s'])).toBe(
    'Create local check fixture',
  )
})

it('uses a sparse copy by default and includes large outputs on request', async () => {
  const output = 'outputs/sample.zip'

  mkdirSync(join(repository, 'outputs'))
  writeFileSync(join(repository, output), 'fixture')
  runGit(['add', output])
  runGit(['commit', '--quiet', '-m', 'Add an output'])

  const args = [
    'HEAD',
    '--',
    process.execPath,
    '-e',
    `process.exit(require('node:fs').existsSync('${output}') ? 1 : 0)`,
  ]

  await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(0)

  vi.stubEnv('GOONK_CHECK_INCLUDE_OUTPUTS', '1')

  await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(1)
  expect(heldCopies()).toEqual([])
})

it('rejects invalid limits before creating a worktree', async () => {
  vi.stubEnv('GOONK_CHECK_MIN_FREE_GIB', 'invalid')

  const args = ['HEAD', '--', process.execPath]

  await expect(runLocalCheck(args, repository, scratchRoot)).rejects.toThrow(
    'doit être un nombre positif',
  )
  expect(heldCopies()).toEqual([])
})

it('rejects invalid arguments and revisions without creating a copy', async () => {
  await expect(runLocalCheck([], repository, scratchRoot)).rejects.toThrow(
    'Utilisation',
  )
  await expect(
    runLocalCheck(['missing-revision', '--', 'git'], repository, scratchRoot),
  ).rejects.toThrow()
  expect(heldCopies()).toEqual([])
})

it('removes its copy when the check command cannot start', async () => {
  const args = ['HEAD', '--', join(fixture, 'missing-check')]

  await expect(runLocalCheck(args, repository, scratchRoot)).rejects.toThrow(
    'ENOENT',
  )
  expect(heldCopies()).toEqual([])
})

it('preserves a checkout locked by a check', async () => {
  const args = ['HEAD', '--', 'git', 'worktree', 'lock', '.']

  await expect(runLocalCheck(args, repository, scratchRoot)).resolves.toBe(0)
  expect(heldCopies()).toHaveLength(1)
})

it('uses the default space floor and rejects an impossible floor', () => {
  vi.stubEnv('GOONK_CHECK_MIN_FREE_GIB', undefined)

  const { bavail, bsize } = statfsSync(scratchRoot)
  const defaultMinimumBytes = 6 * 1024 ** 3

  function verifySpace(): void {
    assertLocalCheckSpace(scratchRoot)
  }

  if (bavail * bsize >= defaultMinimumBytes) {
    expect(verifySpace).not.toThrow()
  } else {
    expect(verifySpace).toThrow('minimum 6 Gio')
  }

  vi.stubEnv('GOONK_CHECK_MIN_FREE_GIB', IMPOSSIBLE_FLOOR)

  expect(() => assertLocalCheckSpace(scratchRoot)).toThrow(
    'Espace libre insuffisant',
  )

  vi.stubEnv('GOONK_CHECK_MIN_FREE_GIB', '0')

  expect(() => assertLocalCheckSpace(scratchRoot)).toThrow(
    'doit être un nombre positif',
  )
})

it('preserves a checkout with active descendants', async () => {
  const running = runLocalCheck(
    [
      'HEAD',
      '--',
      'sh',
      '-c',
      'mkfifo "$TMPDIR/hold"; cat "$TMPDIR/hold" > /dev/null & echo $! > "$TMPDIR/child-pid"',
    ],
    repository,
    scratchRoot,
  )

  await expect(running).resolves.toBe(0)

  const [retained] = heldCopies()

  expect(retained).toBeDefined()

  const childPid = Number(
    readFileSync(
      join(scratchRoot, retained ?? '', 'scratch', 'child-pid'),
      'utf8',
    ),
  )

  process.kill(childPid, 'SIGTERM')
})

it.each<{ signal: NodeJS.Signals; status: number }>([
  { signal: 'SIGINT', status: 130 },
  { signal: 'SIGTERM', status: TERMINATED },
])(
  'forwards $signal to the check process group',
  async ({ signal, status }) => {
    const running = runLocalCheck(
      ['HEAD', '--', process.execPath, '-e', 'process.stdin.resume()'],
      repository,
      scratchRoot,
    )

    process.emit(signal, signal)

    await expect(running).resolves.toBe(status)
    expect(heldCopies()).toEqual([])
  },
)

it('cleans the temporary directory if Git cannot register the checkout', async () => {
  writeFileSync(join(repository, '.git', 'worktrees'), 'blocked by fixture')

  const args = ['HEAD', '--', 'git', 'status']

  await expect(runLocalCheck(args, repository, scratchRoot)).rejects.toThrow()
  expect(heldCopies()).toEqual([])
})

it('handles an interrupt while a missing command is starting', async () => {
  const running = runLocalCheck(
    ['HEAD', '--', join(fixture, 'missing-check')],
    repository,
    scratchRoot,
  )

  process.emit('SIGTERM', 'SIGTERM')

  await expect(running).rejects.toThrow('ENOENT')
  expect(heldCopies()).toEqual([])
})

it('reports when a signal cannot be forwarded', async () => {
  const running = runLocalCheck(
    ['HEAD', '--', process.execPath, '-e', 'process.exit(0)'],
    repository,
    scratchRoot,
  )
  const errorOutput = vi.spyOn(console, 'error')
  const sendSignal = vi.spyOn(process, 'kill').mockImplementationOnce(() => {
    throw new Error('simulated signal failure')
  })

  try {
    process.emit('SIGTERM', 'SIGTERM')

    await expect(running).resolves.toBe(0)
    expect(errorOutput).toHaveBeenCalledWith(
      'Signal du contrôle non transmis.',
      new Error('simulated signal failure'),
    )
  } finally {
    sendSignal.mockRestore()
    errorOutput.mockRestore()
  }
})

it.each([
  { args: ['HEAD', '--', 'git', 'status'], status: 0 },
  { args: [], status: 1 },
])('sets the CLI exit status to $status', async ({ args, status }) => {
  const savedArguments = process.argv
  const savedStatus = process.exitCode
  const workingDirectory = vi.spyOn(process, 'cwd')

  vi.stubEnv('TMPDIR', scratchRoot)
  vi.resetModules()

  try {
    process.argv = [process.execPath, RUNNER, ...args]
    workingDirectory.mockReturnValue(repository)

    await import('./local-check-workspace.mts')

    expect(process.exitCode).toBe(status)
  } finally {
    process.argv = savedArguments
    process.exitCode = savedStatus
    workingDirectory.mockRestore()
  }
})

it('retains the checkout if the process group cannot be inspected', async () => {
  const running = runLocalCheck(
    ['HEAD', '--', process.execPath, '-e', 'process.exit(0)'],
    repository,
    scratchRoot,
  )
  const inspectGroup = vi.spyOn(process, 'kill').mockImplementationOnce(() => {
    throw Object.assign(new Error('permission denied'), { code: 'EPERM' })
  })

  try {
    await expect(running).resolves.toBe(0)
    expect(heldCopies()).toHaveLength(1)
  } finally {
    inspectGroup.mockRestore()
  }
})
