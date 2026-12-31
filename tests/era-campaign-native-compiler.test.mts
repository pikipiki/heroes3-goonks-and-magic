import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  compileNativeCampaign,
  compileNativeSource,
} from '../scripts/era-bridge/campaigns/native-compiler.mjs'
import {
  readOriginalCampaign,
  sha256,
} from '../scripts/era-bridge/campaigns/importer.mjs'

test('all eleven campaign programs compile with explicit source-bound exceptions', () => {
  let scenarios = 0,
    sources = 0
  const exceptions = []

  for (const id of ['zc1', 'zc2', 'zc3', 'zc4']) {
    const file = `mod/wake-of-gods/Mods/maps/content/maps/${id}.vcmp`
    const original = readOriginalCampaign(file),
      compiled = compileNativeCampaign(file)

    assert.equal(compiled.executionValidated, false)

    for (const [index, scenario] of compiled.scenarios.entries()) {
      if (original.maps[index] === undefined) {
        throw new Error('Missing original map')
      }

      scenarios++
      sources += scenario.programs.length

      const merged = scenario.program

      assert.equal(merged.mapSha256, original.maps[index].mapSha256)
      assert.equal(
        merged.blocks.length,
        scenario.programs.reduce((n, p) => n + p.blocks.length, 0),
      )

      let offset = 0,
        initializer = 0

      for (const [sourceIndex, program] of scenario.programs.entries()) {
        if (original.maps[index].sources[sourceIndex] === undefined) {
          throw new Error('Missing source')
        }

        assert.equal(
          program.originalSha256,
          sha256(original.maps[index].sources[sourceIndex].bytes),
        )

        for (const command of program.initializers) {
          const mergedCommand = merged.initializers[initializer++]

          if (mergedCommand === undefined) {
            throw new Error('Missing merged command')
          }

          assert.equal(
            mergedCommand.visibleBlocks,
            offset + command.visibleBlocks,
          )
        }

        offset += program.blocks.length
        exceptions.push(...program.exceptions)
      }

      const repeated = required(
        compileNativeCampaign(file).scenarios[index],
        'scenario',
      )

      assert.deepEqual(
        repeated.program,
        merged,
        'Stable map identity and source order',
      )
    }
  }

  assert.equal(scenarios, 11)
  assert.equal(sources, 137)
  assert.equal(exceptions.filter((e) => e.kind === 'syntax-repair').length, 4)
  assert.equal(
    exceptions.filter((e) => e.kind === 'detached-disabled-receiver').length,
    0,
  )
  assert.equal(new Set(exceptions.map((e) => e.originalSha256)).size, 4)
})

test('source headings preceded by decoration remain active and source identity is verified', () => {
  const campaign = readOriginalCampaign(
    'mod/wake-of-gods/Mods/maps/content/maps/zc1.vcmp',
  )
  const source = campaign.maps
    .flatMap((map) => map.sources)
    .find((s) => s.sha256.startsWith('71bd544f'))

  if (source === undefined) {
    throw new Error('Missing campaign source')
  }

  const program = compileNativeSource(source)

  assert(
    program.initializers.some(
      (c) =>
        c.receiver === 'OB' &&
        c.selectors.map((v) => v.number).join('/') === '41/65/0',
    ),
  )
  assert.throws(
    () =>
      compileNativeSource({
        ...source,
        bytes: Buffer.concat([source.bytes, Buffer.from(' ')]),
      }),
    /identity/,
  )

  const changed = Buffer.from(source.bytes.toString().replace('ZVSE', 'ZVSE\n'))
  const rescanned = compileNativeSource({
    ...source,
    sha256: sha256(changed),
    bytes: changed,
  })

  assert.equal(rescanned.exceptions.length, 0)
  assert(
    rescanned.blocks.some(
      (b) => b.receiver === 'FU' && b.selectors[0]?.number === 111,
    ),
  )
  assert(
    program.blocks.some(
      (b) => b.receiver === 'FU' && b.selectors[0]?.number === 113,
    ),
  )
})
