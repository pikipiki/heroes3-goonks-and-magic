import { expect, it } from 'vitest'
import {
  reviewedSulfide,
  SOURCE_SULFIDE_CONTRACT,
  SULFIDE_REGENERATION,
} from '../../scripts/era-bridge/roster8/sulfide-source.mjs'

type SulfideOptions = {
  sourceId: number
  contract: string
  resolveSpell: (spell: number) => string
}

type SulfideChanges = {
  sourceId?: number | undefined
  contract?: string | undefined
  resolveSpell?: ((spell: number) => string) | undefined
}

const reviewedLines = [
  'ResGen_Type=3',
  'ResGen_Amount=1',
  'Flags=-2147483493',
  'Level=6',
  'Spell effect = 8',
  'Attack effect=4',
  'Resistance effect=15',
  'Fearless=1',
  'Sktransformer=68',
  'Poison=100',
  'Aging=100',
  'Paralyze=100',
  'ParalyzeChance=3',
  'isHellHydra=1',
]
const options: SulfideOptions = {
  sourceId: 339,
  contract: SOURCE_SULFIDE_CONTRACT,
  resolveSpell: (spell: number): string => `core:spell${spell}`,
}

const read: (
  lines: string[],
  changes?: SulfideChanges,
) => ReturnType<typeof reviewedSulfide> = (lines, changes) =>
  reviewedSulfide(lines.join('\r\n'), { ...options, ...changes })

it('describes the reviewed dragon', () => {
  const dragon = read(reviewedLines)

  expect(dragon.abilities).toEqual({
    sourceToxic71: { type: 'SPELL_IMMUNITY', subtype: 'core:spell71', val: 0 },
    sourceToxic73: { type: 'SPELL_IMMUNITY', subtype: 'core:spell73', val: 0 },
    sourceToxic74: { type: 'SPELL_IMMUNITY', subtype: 'core:spell74', val: 0 },
    sourceToxic80: { type: 'SPELL_IMMUNITY', subtype: 'core:spell80', val: 0 },
  })
  expect(dragon.runtime.dailyResources).toEqual({
    resource: 'core:sulfur',
    amount: 1,
    goldPerCreature: 0,
  })
  expect(dragon.source.regeneration).toEqual({
    chancePercent: 50,
    values: [...SULFIDE_REGENERATION],
  })
  expect(dragon.source.statusPower).toBe(100)
})

it('asks for the explicit contract and creature', () => {
  const refusal = 'Explicit whole339 contract required'

  expect(() => reviewedSulfide(reviewedLines.join('\n'))).toThrow(refusal)
  expect(() => read(reviewedLines, { sourceId: 338 })).toThrow(refusal)
  expect(() => read(reviewedLines, { contract: 'other' })).toThrow(refusal)
})

it('refuses a configuration that was not reviewed', () => {
  const refusal = 'Unreviewed source339 CFG'

  const replaceLast: (line: string) => string[] = (line) => [
    ...reviewedLines.slice(0, -1),
    line,
  ]

  expect(() => read(reviewedLines.slice(1))).toThrow(refusal)
  expect(() => read(replaceLast('Level=6'))).toThrow(refusal)
  expect(() => read(replaceLast('Unknown=1'))).toThrow(refusal)
  expect(() => read(replaceLast('isHellHydra=2'))).toThrow(refusal)
  expect(() => read(replaceLast('isHellHydra'))).toThrow(refusal)
})

it('refuses a spell that cannot be named', () => {
  const refusal = 'Unresolved Toxic15 spell71'

  expect(() => read(reviewedLines, { resolveSpell: undefined })).toThrow(
    refusal,
  )
  expect(() =>
    read(reviewedLines, { resolveSpell: (): string => 'poison' }),
  ).toThrow(refusal)
})
