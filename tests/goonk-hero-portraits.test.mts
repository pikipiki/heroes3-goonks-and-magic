import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import portraits from '../web/goonk-hero-portraits-data.mjs'
import artwork from '../web/goonk-hd-portraits-data.mjs'

import type { HeroPortraitFixture } from './quality/node-content-fixtures.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

test('Every Goonk hero resolves to its HD artwork in English and French', () => {
  const read = (file: string): unknown =>
    JSON.parse(
      fs.readFileSync(new URL('../mod/goonk/' + file, import.meta.url)),
    )

  const mod = requireFixture(read('mod.json'), 'portraitManifest'),
    heroes: Record<string, HeroPortraitFixture> = {}

  for (const file of mod.heroes)
    for (const [id, hero] of Object.entries(
      requireFixture(read('Content/' + file), 'portraitHeroes'),
    )) {
      heroes[id] = {
        ...heroes[id],
        ...hero,
        texts: { ...heroes[id]?.texts, ...hero.texts },
      }
    }

  const french = requireFixture(
    Object.assign(
      {},
      ...mod.french.translations.map((file) =>
        requireFixture(read('Content/' + file), 'portraitTranslations'),
      ),
    ),
    'portraitTranslations',
  )
  const art: Record<string, string> = {
    pink: 'paingpaing',
    lancer: 'picpique',
    archer: 'zinzeclair',
    fart: 'bubu',
    vomit: 'glouglou',
    blue: 'bobope',
    fire: 'maillemaille',
  }
  const expected: Record<string, string> = {}

  for (const [id, hero] of Object.entries(heroes)) {
    if (hero.images === undefined) {
      throw new Error('Missing hero images')
    }

    if (hero.texts === undefined) {
      throw new Error('Missing hero texts')
    }

    const creature = required(
      art[
        required(
          required(
            hero.images.large.match(/\/([^/]+)-large\.png$/),
            'portrait pattern',
          )[1],
          'portrait key',
        )
      ],
      'creature',
    )
    const region = required(artwork[creature], 'portrait region')

    assert(
      region.w > 300 && region.h > 300,
      id + ' uses original detailed artwork',
    )

    for (const name of [hero.texts.name, french[`hero.goonk.${id}.name`]]) {
      assert(name, id + ' has both localized names')
      expected[name] = 'goonk:' + creature
    }
  }

  assert.deepEqual(portraits, expected)
  assert.equal(Object.keys(heroes).length, 9)
  assert.equal(
    portraits.Melodia,
    undefined,
    'Other factions keep native portraits',
  )
})
