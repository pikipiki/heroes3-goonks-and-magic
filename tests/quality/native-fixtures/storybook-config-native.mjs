import assert from 'node:assert/strict'
import config from '../vitest.storybook.config.mjs'
assert.deepEqual(config.resolve.dedupe, ['react', 'react-dom', 'storybook'])
assert.equal(config.test.browser.enabled, true)
assert.equal(config.test.browser.headless, true)
assert.ok(config.test.browser.provider)
assert.deepEqual(
  config.test.browser.instances.map(({ browser }) => browser),
  ['chromium', 'webkit'],
)
