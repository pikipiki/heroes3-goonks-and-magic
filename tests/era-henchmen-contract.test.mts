import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  buildHenchmenContract,
  verifyHenchmenContract,
} from '../scripts/era-bridge/gameplay/henchmen.mjs'

import { required } from '../src/browser/required-value.mts'

import { requireFixture } from './quality/node-fixture.mts'

test('Henchmen rules bind to exact upstream blocks and cannot claim system activation', () => {
  const contract = verifyHenchmenContract()

  assert.equal(contract.enabled, false)
  assert.equal(contract.status, 'partial-rule-library')
  assert.equal(contract.blocks.length, 13)
  assert(
    contract.blocks.every(
      (block) =>
        block.source.codeSha256.length === 64 &&
        block.status === 'arithmetic-unit-tested',
    ),
  )
  assert(contract.unresolved.some((line) => line.includes('battleExpAIPct')))
  assert(contract.unresolved.some((line) => line.includes('save/load')))
})

test('native Henchmen settings map exactly to the supplied profile defaults', () => {
  const contract = buildHenchmenContract()
  const source = fs.readFileSync(contract.nativeRules, 'utf8')
  const mapping = {
    battleExpStatic: 'battleStatic',
    battleExpRandom: 'battleRandom',
    battleHeroExpCoef: 'battleHeroCoefficient',
    battleExpPerHeroLv: 'battlePerHeroLevel',
    battleExpMin: 'battleMinimum',
    battleExpMax: 'battleMaximum',
    bonusHeroLvUp: 'heroLevelBonus',
    bonusDaily: 'dailyBonus',
    stackExpEnabled: 'stackExperience',
    bannerEnabled: 'banner',
    bannerFree: 'freeBanner',
    bonusSpellDmgPerPwr: 'spellDamagePerPower',
    moreSpellEveryXKnl: 'knowledgePerExtraSpell',
    battleExpLossPct: 'replacementLossPercent',
    battleExpAIPct: 'aiPercent',
    returnToArmy: 'returnToArmy',
    altExpPerLv: 'alternativeLevelRate',
    campaignTransfer: 'campaignTransfer',
    moreSantaGuards: 'moreSantaGuards',
    reviveAnywhere: 'reviveAnywhere',
  }

  assert.deepEqual(
    Object.keys(mapping).sort(),
    Object.keys(contract.defaults).sort(),
  )

  const configuration = requireFixture(
    JSON.parse(fs.readFileSync(contract.nativeConfiguration.file, 'utf8')),
    'henchmenConfiguration',
  ).henchmen.settings

  assert.deepEqual(
    configuration,
    Object.fromEntries(
      Object.entries(contract.defaults).map(([key, value]) => [
        key,
        settingValue(value),
      ]),
    ),
  )

  for (const [sourceName, nativeName] of Object.entries(mapping)) {
    const value = required(contract.defaults[sourceName], 'setting')
      .replace('TRUE', 'true')
      .replace('FALSE', 'false')

    assert.match(
      source,
      new RegExp('\\b' + nativeName + '=' + value + '\\b'),
      sourceName,
    )
  }
})

function settingValue(value: string): boolean | number {
  if (value === 'TRUE') {
    return true
  }

  if (value === 'FALSE') {
    return false
  }

  return Number(value)
}
