import assert from 'node:assert/strict'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

function plainCapture() {
  const image = new PNG({ width: 10, height: 10 })
  for (let index = 0; index < image.data.length; index += 4) {
    image.data.set([26, 34, 128, 255], index)
  }
  return PNG.sync.write(image)
}

export function runScreenCapture(runner, { cwd, env, label, destination }) {
  assert.ok(runner.endsWith('/material-screen-matrix-e2e.mjs'))
  assert.ok(cwd && label)
  assert.equal(destination, env.UI_CAPTURE_DIR)
  assert.equal(env.UI_CAPTURE_ALL, '1')
  assert.equal(env.UI_COMPARE_BASELINE, '0')
  const sensor = env.UI_MATRIX_CAPTURE_SOURCE
  assert.ok(['reference', 'candidate', 'repeat'].includes(sensor))
  if (sensor === 'reference' && env.GOONK_FIXTURE_BAD_REFERENCE === '1') {
    throw new Error('Controlled reference capture failure')
  }
  if (sensor === 'candidate' && env.GOONK_FIXTURE_REMOVE_DEP) {
    assert.ok(env.GOONK_FIXTURE_REMOVE_DEP.startsWith(env.RUNNER_TEMP + '/cache/'))
    rmSync(env.GOONK_FIXTURE_REMOVE_DEP, { force: true })
  }
  const image = plainCapture()
  for (const screen of env.UI_CASES.split(',')) {
    for (const engine of ['chromium', 'webkit']) {
      const file = `matrix-after-${engine}-${screen}-${env.UI_LANGUAGE}-${env.UI_SIZE}`
      writeFileSync(join(destination, file + '.png'), image)
      if (env.UI_DEPENDENCY_DIR) {
        writeFileSync(join(destination, 'deps-' + file + '.json'), JSON.stringify({
          files: ['/web/game-menu.mjs'], tokens: [],
        }))
      }
    }
  }
}
