import { setLanguage } from '../web/i18n.mjs'
setLanguage('fr')
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { compactResource, RESOURCE_TYPES } from '../web/resources.mjs'
test('Resources use compact French thousands without rounding the available budget upward', () => {
  for (const [n, text] of [
    [0, '0'],
    [999, '999'],
    [1000, '1k'],
    [1499, '1,4k'],
    [19300, '19,3k'],
    [20000, '20k'],
    [999999, '999,9k'],
    [1000000, '1M'],
    [1250000, '1,2M'],
  ])
    assert.equal(compactResource(n), text)
})
test('The seven original resource icons follow engine resource indices', () => {
  assert.deepEqual(
    RESOURCE_TYPES.map((r) => r[0]),
    ['wood', 'mercury', 'ore', 'sulfur', 'crystal', 'gems', 'gold'],
  )
  for (const [key] of RESOURCE_TYPES) {
    const png = fs.readFileSync('web/h3-theme/resource-' + key + '.png')
    assert(png.subarray(1, 4).toString() === 'PNG')
    assert(png.readUInt32BE(16) > 0 && png.readUInt32BE(20) > 0)
  }
})
test('Resource numbers follow the selected language', () => {
  setLanguage('en')
  assert.equal(compactResource(92600), '92.6k')
  setLanguage('fr')
  assert.equal(compactResource(92600), '92,6k')
})
