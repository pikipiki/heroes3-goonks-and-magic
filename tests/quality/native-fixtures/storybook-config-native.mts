import assert from 'node:assert/strict'
import config from '../vitest.storybook.config.mts'

if (config.resolve === undefined) {
  throw new Error('Missing Storybook resolve')
}

if (config.test === undefined) {
  throw new Error('Missing Storybook test')
}

if (config.test.browser === undefined) {
  throw new Error('Missing Storybook test.browser')
}

if (config.test.browser.instances === undefined) {
  throw new Error('Missing Storybook test.browser.instances')
}

assert.deepEqual(config.resolve.dedupe, ['react', 'react-dom'])
assert.equal(config.test.browser.enabled, true)
assert.equal(config.test.browser.headless, true)
assert.ok(config.test.browser.provider)
assert.deepEqual(
  config.test.browser.instances.map(({ browser }) => browser),
  ['chromium', 'webkit'],
)
