import { expect, it } from 'vitest'
import { describeHeroHenchman } from '../../src/browser/hero-henchman-view.mts'
import type { Henchman } from '../../src/browser/henchman-sheet.mts'

const COMPANION: Henchman = {
  revision: 17,
  unit: { id: 21, name: 'Monk', attack: 34 },
  alive: true,
  canResurrect: true,
  resurrectionCost: 700,
  bannerEnabled: true,
  bannerStyle: 0,
  canReturnBanner: true,
  canEquipBanner: true,
  canEquipHeldBanner: true,
  candidates: [
    { id: 9, slot: 2, name: 'Griffin', available: false },
    { id: 11, slot: 0, name: 'Pikeman', available: true },
  ],
}

it('keeps the native revision and distinguishes unavailable, empty, living and fallen companions', () => {
  const absent = describeHeroHenchman({})
  const empty = describeHeroHenchman({
    henchman: { ...COMPANION, unit: null, candidates: null },
  })
  const alive = describeHeroHenchman({ henchman: COMPANION }, { canAct: true })
  const fallen = describeHeroHenchman(
    { henchman: { ...COMPANION, alive: false } },
    { canAct: true },
  )

  expect(absent).toBeUndefined()
  expect(empty?.companion).toEqual({ kind: 'empty' })
  expect(empty?.banner).toBeNull()
  expect(empty?.candidates).toEqual([])
  expect(alive?.revision).toBe(COMPANION.revision)
  expect(alive?.companion).toEqual({
    kind: 'alive',
    unit: COMPANION.unit,
    canDismiss: true,
    canResurrect: false,
  })
  expect(fallen?.companion).toMatchObject({ kind: 'dead', canResurrect: true })
  expect(fallen?.state.resurrectionCost).toBe(COMPANION.resurrectionCost)
  expect(alive?.candidates).toEqual([
    { candidate: COMPANION.candidates?.[0], enabled: false },
    { candidate: COMPANION.candidates?.[1], enabled: true },
  ])
})

it('only enables giving a held banner while holding it and blocks this while pending', () => {
  const hero = { henchman: COMPANION, picked: { name: 'Warlord’s Banner' } }
  const held = describeHeroHenchman(hero, { canAct: true })
  const pending = describeHeroHenchman(hero, { canAct: true, pending: true })
  const spectator = describeHeroHenchman({ henchman: COMPANION })

  expect(held?.companion).toMatchObject({
    canDismiss: false,
    canResurrect: false,
  })
  expect(held?.candidates.every(({ enabled }) => !enabled)).toBe(true)
  expect(held?.banner).toMatchObject({
    showGiveHeld: true,
    canGiveHeld: true,
    canEquip: false,
    canReturn: false,
  })
  expect(held?.banner?.styles.every(({ enabled }) => !enabled)).toBe(true)
  expect(pending?.pending).toBe(true)
  expect(pending?.banner).toMatchObject({
    showGiveHeld: true,
    canGiveHeld: false,
  })
  expect(spectator?.banner).toMatchObject({
    showGiveHeld: false,
    canReturn: false,
  })
})

it('uses the native banner slot and permissions for style, equip and return', () => {
  const generic = describeHeroHenchman(
    { henchman: COMPANION },
    { canAct: true },
  )
  const fromBackpack = describeHeroHenchman(
    { henchman: { ...COMPANION, bannerStyle: -1 } },
    { canAct: true },
  )
  const noReturnOrResurrection = describeHeroHenchman(
    {
      henchman: {
        ...COMPANION,
        alive: false,
        canResurrect: false,
        canReturnBanner: false,
      },
    },
    { canAct: true },
  )
  const noBackpackBanner = describeHeroHenchman(
    { henchman: { ...COMPANION, bannerStyle: -1, canEquipBanner: false } },
    { canAct: true },
  )
  const nonBannerHeld = describeHeroHenchman(
    {
      henchman: { ...COMPANION, canEquipHeldBanner: false },
      picked: { name: 'Ring' },
    },
    { canAct: true },
  )
  const withoutBannerFeature = describeHeroHenchman(
    { henchman: { ...COMPANION, bannerEnabled: false } },
    { canAct: true },
  )

  expect(generic?.banner).toMatchObject({
    equipped: true,
    canEquip: false,
    canReturn: true,
  })
  expect(generic?.banner?.styles[0]).toEqual({
    style: 0,
    selected: true,
    enabled: false,
  })
  expect(generic?.banner?.styles[1]).toEqual({
    style: 1,
    selected: false,
    enabled: true,
  })
  expect(fromBackpack?.banner).toMatchObject({
    equipped: false,
    canEquip: true,
    canReturn: false,
    styles: [],
  })
  expect(noReturnOrResurrection?.banner?.canReturn).toBe(false)
  expect(noReturnOrResurrection?.companion).toMatchObject({
    kind: 'dead',
    canResurrect: false,
  })
  expect(noBackpackBanner?.banner?.canEquip).toBe(false)
  expect(nonBannerHeld?.banner).toMatchObject({
    showGiveHeld: false,
    canGiveHeld: false,
  })
  expect(withoutBannerFeature?.banner).toBeNull()
})
