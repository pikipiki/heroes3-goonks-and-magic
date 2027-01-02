import test from 'node:test'
import assert from 'node:assert/strict'
import { readSpellCatalogue } from './fixtures/era-gameplay/spell-catalogue.mts'
import { compileArtifact } from '../scripts/era-bridge/artifacts/artifacts.mjs'
import { source } from './fixtures/era-gameplay/spell-descriptors.mts'
import { required } from '../src/browser/required-value.mts'
test('spell catalogues keep the source0..69 boundary despite multiline prose', () => {
  const text = source()
  text.splice(4, 0, 'unmatched narrative quote "', 'text\tthat\t1')
  const rows = readSpellCatalogue(text.join('\n'))
  assert.equal(rows.length, 70)
  const lastSpell = required(rows[69], 'lastSpell')
  assert.equal(lastSpell.name, 'Air Elemental')
  const result = compileArtifact({
    id: 192,
    text: 'GivesSpellSet=9',
    spellCatalogue: rows,
    resolveSpell: (id) => 'core:spell' + id,
  })
  assert(result.ok)
  assert.equal(Object.keys(result.patch.bonuses).length, 14)
  assert(!result.patch.bonuses.givenSpell70)
})
test('missing descriptor or reordered source identity cannot produce a shifted catalogue', () => {
  const rows = source()
  rows.splice(5, 1)
  assert.throws(() => readSpellCatalogue(rows.join('\n')), /identity|sequence/)
  assert.throws(
    () => readSpellCatalogue(source().slice(0, 69).join('\n')),
    /identity|sequence/,
  )
})
import fs from 'node:fs'
test('the shipped original table retains the correct level catalogue and creature-spell boundary', () => {
  const rows = readSpellCatalogue(
    fs.readFileSync(
      new URL('./fixtures/tum/SPTRAITS.original.txt', import.meta.url),
      'latin1',
    ),
  )
  const firstSpell = required(rows[0], 'firstSpell')
  assert.equal(firstSpell.level, 1)
  const arrow = required(rows[15], 'arrow')
  assert.equal(arrow.name, 'Magic Arrow')
  const arrowLevel = required(rows[15], 'arrowLevel')
  assert.equal(arrowLevel.level, 1)
  const summon = required(rows[69], 'summon')
  assert.equal(summon.level, 5)
  assert.equal(rows.length, 70)
  for (let level = 1; level <= 4; level++) {
    const result = compileArtifact({
      id: 191 + level,
      text: 'GivesSpellSet=' + (8 + level),
      spellCatalogue: rows,
      resolveSpell: (id) => 'core:spell' + id,
    })
    assert(result.ok)
    assert.deepEqual(
      Object.keys(result.patch.bonuses).map((s) =>
        Number(s.replace('givenSpell', '')),
      ),
      rows.filter((s) => s.level === level).map((s) => s.id),
    )
  }
})
