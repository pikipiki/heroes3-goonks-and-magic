import { expect, it, vi } from 'vitest'
import { describeHeroWarMachineCards } from '../../generated/web/hero-war-machine-cards.mjs'
import { warMachinesMarkup } from '../../generated/web/war-machine-stats.mjs'
import type { HeroWarMachineCardOptions } from '../../src/browser/hero-war-machine-cards.types.mts'
import type { WarMachine } from '../../src/browser/war-machine-stats.mts'

vi.mock('../../web/ui/mui-runtime.mjs', async () => {
  const { readMessage } = await import('../../src/i18n/messages')

  return { readMessage }
})

const ENGLISH: HeroWarMachineCardOptions = {
  language: 'en',
  canChange: false,
  equipped: [
    { slot: 12, name: 'Ballista', icon: 12 },
    { slot: 13, name: 'Ballista', icon: 8 },
    { slot: 14, name: 'Ballista', icon: 0 },
    { slot: 15, name: 'Ballista', icon: 0.5 },
    { slot: 16, name: 'Catapult', icon: 2 },
    { slot: 17, name: 'Ballista', icon: 17 },
  ],
}
const MACHINES: readonly WarMachine[] = [
  {
    name: 'Ballista',
    level: 2,
    count: 0,
    artifact: 0,
    active: true,
    fieldOnly: true,
    stats: {
      baseHealth: 1250,
      healing: 0,
      damagePercent: 70,
      manaPerRound: 0.5,
    },
  },
  {
    name: 'Catapult',
    level: null,
    count: 0.5,
    artifact: null,
    discard: 42,
    stats: {},
  },
  { name: 'Ammo Cart', artifact: 5, discard: 0, stats: null },
]

it('distinguishes absence of the native capability from an empty collection', () => {
  const absent = describeHeroWarMachineCards(undefined, ENGLISH)
  const empty = describeHeroWarMachineCards([], ENGLISH)

  expect(absent).toBeUndefined()
  expect(empty).toEqual({ canChange: false, cards: [] })
  expect(warMachinesMarkup(undefined)).toBe('')
})

it('preserves order, atlas index zero and independent action capabilities', () => {
  const projection = describeHeroWarMachineCards(MACHINES, ENGLISH)

  expect(projection).toEqual({
    canChange: false,
    cards: [
      {
        name: 'Ballista',
        icon: 0,
        level: 2,
        count: 0,
        stats: [
          { name: 'Base HP', value: '1,250' },
          { name: 'Healing per action', value: '0' },
          { name: 'Shot damage', value: '70%' },
        ],
        service: { artifact: 0, active: true, fieldOnly: true },
        discard: undefined,
      },
      {
        name: 'Catapult',
        icon: 2,
        level: undefined,
        count: undefined,
        stats: [],
        service: null,
        discard: 42,
      },
      {
        name: 'Ammo Cart',
        icon: undefined,
        level: undefined,
        count: undefined,
        stats: null,
        service: { artifact: 5, active: false, fieldOnly: false },
        discard: 0,
      },
    ],
  })
})

it('uses the same French statistic messages and number formatting as the native cards', () => {
  const frenchStats = [{ name: 'Catapulte', stats: { manaPerRound: 1250 } }]
  const projection = describeHeroWarMachineCards(frenchStats, {
    ...ENGLISH,
    canChange: true,
    language: 'fr',
  })

  expect(projection?.canChange).toBe(true)
  expect(projection).toHaveProperty(
    ['cards', 0, 'stats'],
    [{ name: 'Mana par round', value: '1\u202f250' }],
  )
})
