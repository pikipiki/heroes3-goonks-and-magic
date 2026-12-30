import { createRequire } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import { heroManaText, heroMovementNode } from '../web/hero-movement.mjs'

import type { LoadJsdom } from './quality/hero-mana.test.types.mts'

const require: LoadJsdom = createRequire(
  new URL('./quality/package.json', import.meta.url),
)
const { JSDOM } = require('jsdom')
const dom = new JSDOM()
globalThis.document = dom.window.document

function readHeroSummaryMarkup(
  state: Parameters<typeof heroMovementNode>[0],
  language?: string,
): string {
  return heroMovementNode(state, language)?.outerHTML ?? ''
}

test('Mana displays zero, its limit and overcharged values without confusing movement points', () => {
  assert.equal(heroManaText(0, 10), 'Mana 0/10')
  assert.equal(heroManaText(999, 10), 'Mana 999/10')
  assert.equal(heroManaText(5, 20, 'fr'), 'Magie 5/20')
  assert.equal(heroManaText(undefined, 10), '')
})
test('Each hero shows its own mana and movement, including the selected-hero fallback', () => {
  const s = {
    heroName: 'Pyre',
    movement: 461,
    heroMana: 0,
    heroManaLimit: 10,
    turn: true,
  }
  assert.match(readHeroSummaryMarkup(s), /461 MP/)
  assert.match(readHeroSummaryMarkup(s), /Mana 0\/10/)
  const html = readHeroSummaryMarkup({
    ...s,
    heroes: [
      { name: 'Pyre', movement: 461, mana: 0, manaLimit: 10 },
      { name: 'Solmyr', movement: 1500, mana: 25, manaLimit: 30 },
    ],
  })
  assert.match(html, /Mana 0\/10/)
  assert.match(html, /Mana 25\/30/)
})

test('Only the selected hero is marked when two heroes have the same display name', () => {
  const html = readHeroSummaryMarkup({
    heroId: 42,
    heroName: 'Iona',
    turn: true,
    heroes: [
      { id: 7, index: 0, name: 'Iona', movement: 500 },
      { id: 42, index: 1, name: 'Iona', movement: 1000 },
    ],
  })
  assert.match(html, /data-hero-index="0" aria-pressed="false"/)
  assert.match(
    html,
    /class="hero-movement-item is-active"><button data-hero-index="1" aria-pressed="true"/,
  )
  assert.equal((html.match(/is-active/g) || []).length, 1)
})

test('The no-spellbook badge is independent of mana and hero selection', () => {
  const state = {
    heroId: 1,
    heroName: 'Rion',
    turn: true,
    heroes: [
      { id: 1, name: 'Rion', mana: 20, manaLimit: 20, hasSpellbook: false },
      { id: 2, name: 'Catherine', mana: 0, manaLimit: 10, hasSpellbook: false },
      { id: 3, name: 'Solmyr', mana: 0, manaLimit: 30, hasSpellbook: true },
      { id: 4, name: 'Astral', mana: 5, manaLimit: 15 },
    ],
  }
  const html = readHeroSummaryMarkup(state)
  assert.match(
    html,
    /Rion.*?Mana 20\/20<\/span><span class="hero-no-spellbook">No spellbook/,
  )
  assert.match(
    html,
    /Catherine.*?Mana 0\/10<\/span><span class="hero-no-spellbook">No spellbook/,
  )
  assert.equal((html.match(/No spellbook/g) || []).length, 2)
  assert.equal(
    (readHeroSummaryMarkup(state, 'fr').match(/Sans grimoire/g) || []).length,
    2,
  )
  assert.match(
    readHeroSummaryMarkup({ heroName: 'Rion', heroHasSpellbook: false }),
    /No spellbook/,
  )
})

test('No hero summary reserves no markup, while available heroes remain selectable', () => {
  for (const language of ['fr', 'en']) {
    assert.equal(
      readHeroSummaryMarkup({ heroes: [], heroName: '', turn: true }, language),
      '',
    )
    assert.equal(readHeroSummaryMarkup({ turn: true }, language), '')
    assert.match(
      readHeroSummaryMarkup(
        { heroes: [{ id: 42, name: 'Iona', movement: 0 }], turn: true },
        language,
      ),
      /Iona/,
    )
  }
})
