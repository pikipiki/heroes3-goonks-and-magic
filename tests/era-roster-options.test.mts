import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileRosterOptionBlock } from '../scripts/era-bridge/erm-options.mjs'
const block = (
  name: string,
  guard: number,
  tier: number,
  variant: number,
  unit: number,
): string =>
  `!?FU(OnGameEnter);\n!!UN:P(${name})/?y99;\n!!FU&y99=${guard}:E;\n` +
  Array.from(
    { length: 9 },
    (_, i) => `!!UN:T${i}/${tier}/${variant}/${unit};`,
  ).join('\n')
const baseline = Object.fromEntries(
  Array.from({ length: 9 }, (_, i): [string, string[][]] => [
    'core:town' + i,
    Array.from({ length: 7 }, () => ['core:a', 'core:b', 'core:c', 'core:d']),
  ]),
)
const args = {
  resolveTown: (i: number) => 'core:town' + i,
  resolveCreature: (i: number) => 'tum-era:actor' + i,
  baselineTowns: baseline,
}
test('Explicit source option guards compile all nine roster removals without changing the baseline', () => {
  const before = JSON.stringify(baseline),
    r = compileRosterOptionBlock(block('WOG_OPT_4TH_UPGRADES', 1, 6, 3, -1), {
      ...args,
      options: { WOG_OPT_4TH_UPGRADES: false },
    })
  assert(r.executed)
  assert.equal(Object.keys(r.factions).length, 9)
  if (r.factions['core:town0'] === undefined) {
    throw new Error('Missing fixture town')
  }
  if (r.factions['core:town0'].town.creatures[6] === undefined) {
    throw new Error('Missing fixture roster tier')
  }
  assert.equal(r.factions['core:town0'].town.creatures[6].length, 3)
  assert.equal(JSON.stringify(baseline), before)
})
test('Disabled eighth-roster branch never activates unresolved source actors', () => {
  const r = compileRosterOptionBlock(
    block('WOG_OPT_8TH_MONSTERS', 0, 7, 0, 269),
    {
      ...args,
      resolveCreature: () => undefined,
      options: { WOG_OPT_8TH_MONSTERS: false },
    },
  )
  assert(!r.executed)
  assert.deepEqual(r.factions, {})
  assert.throws(
    () =>
      compileRosterOptionBlock(block('WOG_OPT_8TH_MONSTERS', 0, 7, 0, 269), {
        ...args,
        resolveCreature: () => undefined,
        options: { WOG_OPT_8TH_MONSTERS: true },
      }),
    /Unclosed source creature/,
  )
})
test('Conditional compiler rejects unknown events, options, memory writes and incomplete town sets', () => {
  const s = block('WOG_OPT_8TH_MONSTERS', 0, 7, 0, 269),
    options = { WOG_OPT_8TH_MONSTERS: true }
  for (const text of [
    s.replace('OnGameEnter', 'OnEveryDay'),
    s.replace('WOG_OPT_8TH_MONSTERS', 'WOG_OPT_UNKNOWN'),
    s + '\n!!UN:C123/4/1;',
    s.replace('!!UN:T8/7/0/269;', ''),
  ])
    assert.throws(() => compileRosterOptionBlock(text, { ...args, options }))
  assert.throws(
    () => compileRosterOptionBlock(s, args),
    /No default is inferred/,
  )
})
