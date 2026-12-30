import { expect, it } from 'vitest'
import { adviseCreatureExchange } from '../../web/creature-exchange-advisor.mjs'

const unit = (overrides = {}) => ({
  id: 1,
  slot: 0,
  name: 'Pikeman',
  count: 10,
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  combatTraits: { abilities: [] },
  ...overrides,
})

const swordsmen = (count: number) =>
  unit({
    name: 'Swordsman',
    count,
    attack: 10,
    defense: 10,
    damageMin: 6,
    damageMax: 9,
    health: 35,
    speed: 6,
  })

const zombies = (count: number) =>
  unit({
    id: 9,
    name: 'Zombie',
    count,
    nativeFlags: { undead: true },
    speed: 6,
  })

it('weighs an undead recruit against a living army in both languages', () => {
  const mixed = adviseCreatureExchange(zombies(3), [swordsmen(16), null], 'en')

  expect(mixed).toMatchObject({
    verdict: 'neutral',
    action: 'add',
    targetSlot: 1,
    shortBadge: 'Mixed',
  })

  if (mixed === null) {
    throw new Error('Expected fixture value')
  }

  expect(mixed.headline).toBe('Mixed: empty slot, but team trade-off')

  const avoided = adviseCreatureExchange(zombies(1), [swordsmen(7)], 'fr')

  expect(avoided).toMatchObject({
    verdict: 'not-recommended',
    targetSlot: 1,
    shortBadge: 'Éviter',
  })

  if (avoided === null) {
    throw new Error('Expected fixture value')
  }

  expect(avoided.headline).toContain('Déconseillé')

  const undeadArmy = [swordsmen(5), unit({ ...zombies(5), id: 8, slot: 1 })]
  const alreadyPenalised = adviseCreatureExchange(zombies(2), undeadArmy, 'fr')

  if (alreadyPenalised === null) {
    throw new Error('Expected fixture value')
  }

  expect(alreadyPenalised.teamNotes).toContainEqual({
    kind: 'neutral',
    text: 'Mort-vivant (pénalité de moral déjà active)',
  })
})

it('announces the first ranged unit in English', () => {
  const archers = unit({ id: 5, name: 'Archer', shooter: true, shots: 12 })
  const advice = adviseCreatureExchange(archers, [unit()], 'en')

  if (advice === null) {
    throw new Error('Expected fixture value')
  }

  expect(advice.teamNotes).toContainEqual({
    kind: 'good',
    text: 'Adds the army’s first ranged unit',
  })
})

const golems = (overrides = {}) =>
  unit({ name: 'Golem', nativeFlags: { nonLiving: true }, ...overrides })

it('explains a weaker swap without listed differences', () => {
  const army = Array.from({ length: 7 }, (_entry, slot) =>
    golems({ id: 20 + slot, slot, damageMin: 10, damageMax: 10, health: 100 }),
  )
  const weaker = golems({ id: 40, name: 'Clay', damageMin: 9, damageMax: 9 })

  for (const [language, text] of [
    ['fr', 'Réduirait la puissance globale de votre armée.'],
    ['en', 'Would reduce your overall army power.'],
  ]) {
    const advice = adviseCreatureExchange(
      { ...weaker, health: 90 },
      army,
      language,
    )

    expect(advice).toMatchObject({ verdict: 'not-recommended', why: text })
  }
})

it('swaps out a powerless undead stack from a slotless army', () => {
  const army = [
    golems({
      id: 30,
      slot: undefined,
      name: 'Ghost',
      damageMin: 0,
      damageMax: 0,
    }),
    ...Array.from({ length: 5 }, (_entry, index) =>
      golems({ id: 31 + index, slot: undefined }),
    ),
    unit({ ...zombies(4), id: 36, slot: undefined }),
  ]
  const advice = adviseCreatureExchange(
    golems({ id: 50, count: 30 }),
    army,
    'en',
  )

  expect(advice).toMatchObject({ action: 'swap', targetSlot: null })

  if (advice === null) {
    throw new Error('Expected fixture value')
  }

  expect(advice.deltaPercent).toBe(100)
})

it('swaps the stack with the best net gain wherever it stands', () => {
  const guards = Array.from({ length: 7 }, (_entry, index) =>
    unit({
      id: index,
      slot: index,
      name: `Guard ${index}`,
      count: index === 5 ? 1 : 30,
    }),
  )
  const advice = adviseCreatureExchange(
    unit({ id: 99, name: 'Recruit', count: 15 }),
    guards,
  )

  expect(advice).toMatchObject({
    action: 'swap',
    verdict: 'recommended',
    targetSlot: 5,
  })

  if (advice === null) {
    throw new Error('Expected fixture value')
  }

  expect(advice.targetUnit).toBe(guards[5])
})

it('keeps the first of several stacks that offer the same net gain', () => {
  const guards = Array.from({ length: 7 }, (_entry, index) =>
    unit({
      id: index,
      slot: index,
      name: `Guard ${index}`,
      count: index === 2 || index === 5 ? 1 : 30,
    }),
  )
  const advice = adviseCreatureExchange(
    unit({ id: 99, name: 'Recruit', count: 15 }),
    guards,
  )

  expect(advice).toMatchObject({ action: 'swap', targetSlot: 2 })

  if (advice === null) {
    throw new Error('Expected fixture value')
  }

  expect(advice.targetUnit).toBe(guards[2])
})
