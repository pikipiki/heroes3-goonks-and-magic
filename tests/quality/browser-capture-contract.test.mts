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
import { expect, test, vi } from 'vitest'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mts'
import { runWithBrowserRetry } from '../../work/browser-tests/retry-browser-crash.mts'

const sourceRoot = fileURLToPath(new URL('../..', import.meta.url))
const retryPath = 'work/browser-tests/retry-browser-crash.mts'

const digest = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

function put(path: string, bytes: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, bytes)
}

test('stable capture uses chromium baseline flags and caller options without mutation', () => {
  const launch = vi.fn(() => 'launched')
  const engine = { name: () => 'chromium', launch }

  expect(launchForCapture(engine)).toBe('launched')
  expect(launch).toHaveBeenLastCalledWith({
    headless: true,
    args: ['--disable-lcd-text'],
  })

  const caller = { headless: false, args: ['--example'], channel: 'test' }

  expect(launchForCapture(engine, caller)).toBe('launched')
  expect(launch).toHaveBeenLastCalledWith({
    ...caller,
    args: ['--disable-lcd-text', '--example'],
  })
  expect(caller.args).toEqual(['--example'])
})

test('stable capture on an unlisted engine keeps only caller flags', () => {
  const launch = vi.fn(() => 'different-browser')

  expect(
    launchForCapture({ name: () => 'webkit', launch }, { args: ['test'] }),
  ).toBe('different-browser')
  expect(launch).toHaveBeenCalledWith({ headless: true, args: ['test'] })
})

test('missing stderr is not a browser crash and never schedules a retry', () => {
  const spawn = vi.fn(() => ({ status: null, stderr: undefined }))

  expect(runWithBrowserRetry('unused.mjs', undefined, spawn)).toBe(1)
  expect(spawn).toHaveBeenCalledOnce()
})

test('real retry CLI forwards arguments and status to an original generic child fixture', () => {
  const dir = mkdtempSync(join(tmpdir(), 'retry-fixture-'))

  try {
    const cli = join(dir, retryPath)

    mkdirSync(dirname(cli), { recursive: true })
    copyFileSync(join(sourceRoot, retryPath), cli)

    const helperPath = 'src/browser/required-value.mts'
    const helper = join(dir, helperPath)

    mkdirSync(dirname(helper), { recursive: true })
    copyFileSync(join(sourceRoot, helperPath), helper)

    const child = join(dir, 'child.mjs')

    put(
      child,
      'console.log(process.argv.slice(2).join(":")); process.exitCode = 7;\n',
    )

    const environment = { ...process.env }

    delete environment.NODE_V8_COVERAGE

    const configured = process.env.GOONK_CLI_V8_DIR

    if (configured) {
      const target = resolve(configured)

      mkdirSync(target, { recursive: true })

      const invocation = mkdtempSync(join(target, 'invocation-'))
      const rawDirectory = join(invocation, 'raw')

      mkdirSync(rawDirectory)

      const sourceBytes = readFileSync(cli)
      const childBytes = readFileSync(child)
      const sourceSnapshot = `sources/${retryPath}`
      const ignoredSnapshot = 'ignored/child.mjs'

      put(join(invocation, sourceSnapshot), sourceBytes)
      put(join(invocation, ignoredSnapshot), childBytes)
      put(
        join(invocation, 'source-map.json'),
        JSON.stringify({
          version: 1,
          files: [
            {
              projectPath: retryPath,
              fixtureUrl: pathToFileURL(realpathSync(cli)).href,
              sha256: digest(sourceBytes),
              snapshotPath: sourceSnapshot,
            },
          ],
          ignored: [
            {
              fixtureUrl: pathToFileURL(realpathSync(child)).href,
              sha256: digest(childBytes),
              snapshotPath: ignoredSnapshot,
            },
          ],
        }),
      )
      environment.NODE_V8_COVERAGE = rawDirectory
    }

    const result = spawnSync(
      process.execPath,
      [cli, child, 'first', 'second'],
      {
        cwd: dir,
        env: environment,
        encoding: 'utf8',
        timeout: 5000,
      },
    )

    expect(result.error).toBeUndefined()
    expect(result.status).toBe(7)
    expect(result.stdout.trim()).toBe('first:second')
    expect(result.stderr).toBe('')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
