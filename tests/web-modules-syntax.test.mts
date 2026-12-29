import { test } from 'node:test'
import assert from 'node:assert/strict'
import filesystem from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

import type { DefaultDirectoryNamesOptions } from '../scripts/fs-directory-names.d.mts'

test('All client modules parse before publication', () => {
  for (const folder of ['web', 'generated/web']) {
    const files = filesystem
      .readdirSync(folder, {
        recursive: true,
      } satisfies DefaultDirectoryNamesOptions)
      .filter((file) => /\.m?js$/u.test(file))

    for (const file of files) {
      const filePath = path.join(folder, file)
      const result = spawnSync(process.execPath, ['--check', filePath], {
        encoding: 'utf8',
      })

      assert.equal(
        result.status,
        0,
        `Syntax error in ${filePath}: ${result.stderr}`,
      )
    }
  }
})
