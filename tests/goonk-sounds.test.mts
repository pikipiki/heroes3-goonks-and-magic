import { required } from '../src/browser/required-value.mts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const creatures = requireFixture(
    JSON.parse(fs.readFileSync('mod/goonk/Content/config/creatures.json')),
    'creatureSounds',
  ),
  expected = {
    paingpaing: 'nose',
    picpique: 'spear',
    zinzeclair: 'lightning',
    bubu: 'fart',
    glouglou: 'vomit',
    bobope: 'boulder',
    maillemaille: 'fire',
  }

test('Every Goonk and evolution uses its own attack effect for melee and shooting', () => {
  for (const [id, effect] of Object.entries(expected))
    for (const suffix of ['', 'Royal', 'Exalted']) {
      const attackCreature = required(creatures[id + suffix], 'creature')

      assert.equal(attackCreature.sound.attack, 'goonk/' + effect + '.wav')

      const shootCreature = required(creatures[id + suffix], 'creature')

      assert.equal(shootCreature.sound.shoot, 'goonk/' + effect + '.wav')
    }
})
test('Generated effects are short, non-silent mono PCM WAVs supported by the engine', () => {
  for (const effect of Object.values(expected)) {
    const data = fs.readFileSync(
      'mod/goonk/Content/Sounds/goonk/' + effect + '.wav',
    )

    assert.equal(data.toString('ascii', 0, 4), 'RIFF')
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')

    let fmt, pcm

    for (let i = 12; i + 8 <= data.length;) {
      const size = data.readUInt32LE(i + 4),
        chunk = data.toString('ascii', i, i + 4)

      if (chunk === 'fmt ') fmt = data.subarray(i + 8, i + 8 + size)

      if (chunk === 'data') pcm = data.subarray(i + 8, i + 8 + size)

      i += 8 + size + (size % 2)
    }

    if (fmt === undefined) {
      throw new Error('Missing format')
    }

    if (pcm === undefined) {
      throw new Error('Missing samples')
    }

    assert.equal(fmt.readUInt16LE(0), 1)
    assert.equal(fmt.readUInt16LE(2), 1)
    assert.equal(fmt.readUInt32LE(4), 22050)
    assert.equal(fmt.readUInt16LE(14), 16)
    assert(pcm.length >= 22050 * 0.5 * 2 && pcm.length <= 22050 * 1.3 * 2)

    let peak = 0

    for (let i = 0; i < pcm.length; i += 2)
      peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)))

    assert(peak > 3000 && peak < 32767)
  }
})
