import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  browserScript,
  runWithBrowserRetry,
} from '../../../work/browser-tests/retry-browser-crash.mts'

const BROWSER_FIXTURE = join(import.meta.dirname, '../../../work/browser-tests')
const REGISTRATION = join(BROWSER_FIXTURE, 'register-migrated-fixtures.mts')
const RETRY = join(BROWSER_FIXTURE, 'retry-browser-crash.mts')
const CHILD = join(import.meta.dirname, 'retry-child.mts')
const INITIAL_OPTIONS = process.env['NODE_OPTIONS']
const CHILD_SOURCE =
  'console.log(process.argv.slice(2).join(":")); process.exitCode = Number(process.argv[2])\n'
const SUCCESS = '0'
const FAILURE = '7'
const FAILED_STATUS = Number(FAILURE)

writeFileSync(REGISTRATION, 'export {}\n', { flag: 'wx' })
writeFileSync(CHILD, CHILD_SOURCE, { flag: 'wx' })

let launches = 0

function recover(): { status: number; stderr?: string } {
  launches += 1
  if (launches === 1) {
    return { status: 1, stderr: 'Target crashed' }
  }

  return { status: 0 }
}

function interrupted(): { status: null } {
  return { status: null }
}

try {
  delete process.env['NODE_OPTIONS']
  assert.equal(runWithBrowserRetry(CHILD, [SUCCESS]), 0)
  process.env['NODE_OPTIONS'] = '--no-warnings'
  assert.equal(runWithBrowserRetry(CHILD, [FAILURE]), FAILED_STATUS)

  assert.equal(browserScript(CHILD.replace(/\.mts$/u, '.mjs')), CHILD)
  assert.equal(browserScript(CHILD), CHILD)
  assert.equal(browserScript('original.mjs'), 'original.mjs')
  assert.equal(runWithBrowserRetry(CHILD, [], recover), 0)
  assert.equal(launches, 2)
  assert.equal(runWithBrowserRetry(CHILD, [], interrupted), 1)

  renameSync(REGISTRATION, REGISTRATION + '.fixture')
  const result = spawnSync(
    process.execPath,
    [RETRY, CHILD, FAILURE, 'second'],
    { encoding: 'utf8' },
  )

  assert.ifError(result.error)
  assert.equal(result.status, FAILED_STATUS)
  assert.equal(result.stdout.trim(), '7:second')
  assert.equal(result.stderr, '')
} finally {
  if (INITIAL_OPTIONS === undefined) {
    delete process.env['NODE_OPTIONS']
  } else {
    process.env['NODE_OPTIONS'] = INITIAL_OPTIONS
  }
}
