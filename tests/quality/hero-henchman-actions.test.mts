import { expect, it, vi } from 'vitest'
import {
  createHeroHenchmanActions,
  settleHeroHenchman,
} from '../../generated/web/hero-henchman-actions.mjs'
import { createHeroSession } from '../../generated/web/hero-sheet-data.mjs'
import type { Henchman } from '../../src/browser/henchman-sheet.mts'
import type { HeroWindow } from '../../src/browser/hero-sheet-data.mts'

const CREATURE = { id: 77, name: 'Griffin' }
const COMPANION: Henchman = {
  revision: 3,
  unit: CREATURE,
  alive: true,
  bannerEnabled: true,
  bannerStyle: 0,
  canReturnBanner: true,
  candidates: [{ ...CREATURE, slot: 2, available: true }],
}
const HERO: HeroWindow = {
  id: 21,
  slots: [],
  backpack: [],
  henchman: COMPANION,
}

function prepareCompanion(heroWindow: HeroWindow = HERO) {
  const command = vi.fn()
  const render = vi.fn()
  const session = createHeroSession()

  session.tab = 'henchman'
  session.state = { mode: 'hero', turn: true, heroWindow }

  const performAction = createHeroHenchmanActions({ session, command, render })

  return { session, command, render, performAction }
}

it('matches a candidate by slot and creature and waits for the hero revision', () => {
  const { session, command, render, performAction } = prepareCompanion()

  performAction({ kind: 'choose', slot: 2, creature: 99 })
  performAction({ kind: 'choose', slot: 2, creature: CREATURE.id })
  settleHeroHenchman(session)
  performAction({ kind: 'dismiss' })

  expect(command).toHaveBeenCalledExactlyOnceWith(
    112,
    HERO.id,
    0,
    2,
    CREATURE.id,
    3,
  )
  expect(render).toHaveBeenCalledOnce()
  expect(session.henchmanPending).toEqual({ hero: HERO.id, revision: 3 })

  const nextHero = { ...HERO, henchman: { ...COMPANION, revision: 4 } }

  session.state = { ...session.state, heroWindow: nextHero }
  settleHeroHenchman(session)
  performAction({ kind: 'dismiss' })

  expect(command).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenLastCalledWith(112, HERO.id, 1, -1, -1, 4)
})

it('does not carry a pending action to another hero with the same revision', () => {
  const { session, command, performAction } = prepareCompanion()

  performAction({ kind: 'returnBanner' })

  const nextHero = { ...HERO, id: 22 }

  session.state = { ...session.state, heroWindow: nextHero }
  performAction({ kind: 'returnBanner' })

  expect(command).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenLastCalledWith(112, nextHero.id, 5, -1, -1, 3)
})

it('permits only the held banner action with an artefact on the cursor', () => {
  const hero = {
    ...HERO,
    picked: { name: 'Warlord’s Banner' },
    henchman: { ...COMPANION, alive: false, canEquipHeldBanner: true },
  }
  const { command, performAction } = prepareCompanion(hero)

  performAction({ kind: 'resurrect' })
  performAction({ kind: 'style', slot: 2 })
  performAction({ kind: 'giveHeldBanner' })

  expect(command).toHaveBeenCalledExactlyOnceWith(112, HERO.id, 6, -1, -1, 3)
})

it('keeps style zero equipped and accepts only a different valid style', () => {
  const { command, performAction } = prepareCompanion()

  performAction({ kind: 'equipBanner' })
  performAction({ kind: 'style', slot: 9 })
  performAction({ kind: 'style', slot: 0 })
  performAction({ kind: 'style', slot: 2 })

  expect(command).toHaveBeenCalledExactlyOnceWith(112, HERO.id, 4, 2, -1, 3)
})
