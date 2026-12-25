import { createOrderWait } from './engine/order-wait.mjs'
import type {
  CastObservation,
  HeroIdentity,
  SpellMemory,
  UsedSpell,
} from './spell-memory.types.mjs'

const CASTING_MODES: ReadonlySet<string | undefined> = new Set([
  'battle',
  'spellbook',
])

function isSpent(
  { hero, mana }: CastObservation,
  spell: Pick<UsedSpell, 'hero' | 'mana'>,
): boolean {
  return hero === spell.hero && mana !== undefined && mana < spell.mana
}

function isCanceled(observation: CastObservation, spell: UsedSpell): boolean {
  const { hero, mode, reopened } = observation

  return (
    !isSpent(observation, spell) &&
    (hero !== spell.hero || reopened || !CASTING_MODES.has(mode))
  )
}

export function createSpellMemory(): SpellMemory {
  const used = new Map<HeroIdentity, UsedSpell>()
  const cast = createOrderWait<UsedSpell, CastObservation>({
    isObserved: isSpent,
    isAbandoned: isCanceled,
  })

  function previousOf(hero: HeroIdentity): UsedSpell | null {
    return used.get(hero) ?? null
  }

  function isWaiting(): boolean {
    return cast.pending !== null
  }

  function settle(observation: CastObservation): void {
    const settled = cast.settle(observation)

    if (settled?.outcome === 'observed') {
      used.set(settled.order.hero, settled.order)
    }
  }

  return {
    previousOf,
    isWaiting,
    begin: cast.begin,
    forget: cast.forget,
    settle,
  }
}
