import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

import type { ScreenCaptureOptions } from './screen-matrix-capture-fixture.types.mts'

function plainCapture(color: readonly [number, number, number]): Buffer {
  const image = new PNG({ width: 10, height: 10 })
  for (let index = 0; index < image.data.length; index += 4) {
    image.data.set([...color, 255], index)
  }
  return PNG.sync.write(image)
}

export function runScreenCapture(
  runner: string,
  { cwd, env, label, destination }: ScreenCaptureOptions,
): void {
  assert.ok(runner.endsWith('/material-screen-matrix-e2e.mjs'))
  assert.ok(cwd && label)
  assert.equal(destination, env.UI_CAPTURE_DIR)
  assert.equal(env.UI_CAPTURE_ALL, '1')
  assert.equal(env.UI_COMPARE_BASELINE, '0')
  const captureSource = env.UI_MATRIX_CAPTURE_SOURCE
  assert.ok(['reference', 'candidate', 'repeat'].includes(captureSource))
  const fromReference = captureSource === 'reference'
  if (fromReference && env.GOONK_FIXTURE_BAD_REFERENCE === '1') {
    throw new Error('Controlled reference capture failure')
  }
  const plain = plainCapture([26, 34, 128])
  const changed = plainCapture([210, 34, 20])
  for (const screen of env.UI_CASES.split(',')) {
    for (const engine of ['chromium', 'webkit']) {
      const file = `matrix-after-${engine}-${screen}-${env.UI_LANGUAGE}-${env.UI_SIZE}`
      const altered =
        !fromReference && `${file}.png` === env.GOONK_FIXTURE_CHANGED
      writeFileSync(join(destination, `${file}.png`), altered ? changed : plain)
      if (env.UI_DEPENDENCY_DIR) {
        writeFileSync(
          join(destination, `deps-${file}.json`),
          JSON.stringify({ files: ['/web/game-menu.mjs'], tokens: [] }),
        )
      }
    }
  }
}
