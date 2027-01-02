import { requireFixture } from './quality/node-fixture.mts'
import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
const project =
  process.env.TUM_PROJECT_ROOT || fileURLToPath(new URL('../', import.meta.url))
const { readEraSoundArchive, createEraBankSoundResolver } = requireFixture(
  await import(
    pathToFileURL(
      process.env.TUM_SOUND_MODULE ||
        path.join(project, 'tests/fixtures/era-gameplay/bank-sounds.mts'),
    ).href
  ),
  'soundModule',
)
const fixture = () => {
  const b = Buffer.alloc(64)
  b.writeUInt32LE(1, 0)
  b.write('TEST', 4)
  b.writeUInt32LE(52, 44)
  b.writeUInt32LE(12, 48)
  b.write('RIFF', 52)
  b.writeUInt32LE(4, 56)
  b.write('WAVE', 60)
  return b
}
test('native SND basename+WAV directory grammar and bounds preserve bytes exactly', () => {
  const b = fixture(),
    a = readEraSoundArchive(b)
  assert.deepEqual(a.names, ['TEST.wav'])
  assert.deepEqual(a.extract('test.WAV'), b.subarray(52))
  const bad = fixture()
  bad.writeUInt32LE(4096, 44)
  assert.throws(
    () => readEraSoundArchive(bad),
    (e) => {
      if (typeof e !== 'object' || e === null) {
        throw new Error('Missing sound error')
      }
      if (!('code' in e)) {
        throw new Error('Missing sound error code')
      }
      return e.code === 'INVALID_SOUND_ENTRY'
    },
  )
  assert.throws(
    () => readEraSoundArchive(Buffer.alloc(3)),
    (e) => {
      if (typeof e !== 'object' || e === null) {
        throw new Error('Missing sound error')
      }
      if (!('code' in e)) {
        throw new Error('Missing sound error code')
      }
      return e.code === 'INVALID_SOUND_ARCHIVE'
    },
  )
})
test(
  'eight original active-bank WAV assets are namespaced and match original source bytes',
  { skip: !process.env.TUM_SOURCE_ROOT },
  () => {
    const resolve = createEraBankSoundResolver(
        required(process.env.TUM_SOURCE_ROOT, 'sound source'),
      ),
      names = [
        'CEMETRY.wav',
        'LOOPCMTR.wav',
        'REDTWRVS.wav',
        'REDTWRLO.wav',
        'mansionv.wav',
        'LOOPMANS.wav',
        'SORCENTR.wav',
        'SORCERESSLOOP.wav',
      ]
    for (const name of names) {
      const source = resolve(name),
        file = path.join(
          process.env.TUM_SOUND_CONTENT_ROOT || project,
          'mod/tum-era/content/Sounds/tum-era/objects',
          name,
        ),
        bytes = fs.readFileSync(file)
      assert.deepEqual(bytes, source.bytes)
      assert.equal(
        crypto.createHash('sha256').update(bytes).digest('hex'),
        source.sha256,
      )
      assert.equal(source.archive, 'AmeCre.snd')
    }
  },
)
