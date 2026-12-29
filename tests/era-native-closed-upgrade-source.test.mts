import test from 'node:test'
import assert from 'node:assert/strict'
import { readUnconditionalSourceUpgrades } from '../scripts/era-bridge/creatures/native-closed-upgrade-source.mjs'
test('symbolic/numeric depth-zero upgrade assignments override cfg and earlier values', () => {
  const s =
    '!?FU(tum_SetUpNewUpgrades);\n!!MA:U304/305;\n!!MA:U(A)/(B);\n!!if&x1;\n!!MA:U304/999;\n!!en;\n!!MA:U(A)/(CORE);\n!#FU(tum_SetUpNewUpgrades):P;'
  const r = readUnconditionalSourceUpgrades(s, '!#DC(A)=265;\n!#DC(B)=266;', {
    CORE: 133,
  })
  const numericUpgrade = r.upgrades.get(304)
  const symbolicUpgrade = r.upgrades.get(265)

  assert.ok(numericUpgrade)
  assert.ok(symbolicUpgrade)
  assert.equal(numericUpgrade.to, 305)
  assert.equal(symbolicUpgrade.to, 133)
  assert.equal(r.conditional.length, 1)
})
test('unresolved aliases and missing function boundaries stay explicit', () => {
  const r = readUnconditionalSourceUpgrades(
    '!?FU(tum_SetUpNewUpgrades);\n!!MA:U(A)/(B);\n!#FU(tum_SetUpNewUpgrades):P;',
    '',
  )
  assert.equal(r.unresolved.length, 1)
  assert.equal(r.upgrades.size, 0)
  assert.throws(() => readUnconditionalSourceUpgrades('', ''), /bounded/)
})
