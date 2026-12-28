import { heroOrders } from './engine/hero-orders.mjs'
import { isOwned } from './hero-sheet-data.mjs'
import { describeHeroHenchman } from './hero-henchman-view.mjs'
import type {
  HeroHenchmanAction,
  HeroHenchmanActionOptions,
  HeroHenchmanOrder,
} from './hero-henchman-actions.types.mjs'
import type { HeroSession } from './hero-sheet-data.mjs'
import type { HeroHenchmanView } from './hero-henchman-view.types.mjs'

const CHOOSE_HENCHMAN = 0
const DISMISS_HENCHMAN = 1
const RESURRECT_HENCHMAN = 2
const EQUIP_BANNER = 3
const CHANGE_BANNER_STYLE = 4
const RETURN_BANNER = 5
const GIVE_HELD_BANNER = 6
const NO_SLOT_OR_CREATURE = -1

function withoutTarget(action: number): HeroHenchmanOrder {
  return { action, slot: NO_SLOT_OR_CREATURE, creature: NO_SLOT_OR_CREATURE }
}

function chooseCandidate(
  candidates: HeroHenchmanView['candidates'],
  slot: number,
  creature: number,
): HeroHenchmanOrder | undefined {
  const match = candidates.find(
    ({ candidate }) => candidate.slot === slot && candidate.id === creature,
  )
  if (match?.enabled) {
    return { action: CHOOSE_HENCHMAN, slot, creature }
  }

  return undefined
}

function changeStyle(
  styles: NonNullable<HeroHenchmanView['banner']>['styles'],
  slot: number,
): HeroHenchmanOrder | undefined {
  const match = styles.find((choice) => choice.style === slot)
  if (match?.enabled) {
    return { action: CHANGE_BANNER_STYLE, slot, creature: NO_SLOT_OR_CREATURE }
  }

  return undefined
}

function resolveHenchmanOrder(
  { companion, banner, candidates }: HeroHenchmanView,
  action: HeroHenchmanAction,
): HeroHenchmanOrder | undefined {
  switch (action.kind) {
    case 'choose':
      return chooseCandidate(candidates, action.slot, action.creature)
    case 'dismiss': {
      const mayDismiss = companion.kind !== 'empty' && companion.canDismiss

      return mayDismiss ? withoutTarget(DISMISS_HENCHMAN) : undefined
    }
    case 'resurrect': {
      const mayResurrect = companion.kind !== 'empty' && companion.canResurrect

      return mayResurrect ? withoutTarget(RESURRECT_HENCHMAN) : undefined
    }
    case 'style':
      return banner ? changeStyle(banner.styles, action.slot) : undefined
    case 'equipBanner':
      return banner?.canEquip ? withoutTarget(EQUIP_BANNER) : undefined
    case 'returnBanner':
      return banner?.canReturn ? withoutTarget(RETURN_BANNER) : undefined
    case 'giveHeldBanner':
      return banner?.canGiveHeld ? withoutTarget(GIVE_HELD_BANNER) : undefined
  }
}

function isCurrentHenchmanPending(session: HeroSession): boolean {
  const { henchmanPending } = session
  if (!henchmanPending) {
    return false
  }

  const hero = session.state.heroWindow
  const sameHero = henchmanPending.hero === hero?.id
  const sameRevision = henchmanPending.revision === hero?.henchman?.revision

  return sameHero && sameRevision
}

export function settleHeroHenchman(session: HeroSession): void {
  if (!isCurrentHenchmanPending(session)) {
    session.henchmanPending = null
  }
}

export function createHeroHenchmanActions({
  session,
  command,
  render,
}: HeroHenchmanActionOptions): (action: HeroHenchmanAction) => void {
  function performAction(action: HeroHenchmanAction): void {
    const { heroWindow, mode, turn } = session.state
    const isOpen = mode === 'hero' && session.tab === 'henchman'
    if (!isOpen || !heroWindow) {
      return
    }

    const canManage = turn && isOwned(heroWindow)
    if (!canManage) {
      return
    }

    const pending = isCurrentHenchmanPending(session)
    const view = describeHeroHenchman(heroWindow, {
      canAct: canManage,
      pending,
    })
    if (!view) {
      return
    }

    settleHeroHenchman(session)
    const order = resolveHenchmanOrder(view, action)
    if (!order) {
      return
    }

    const { revision } = view
    session.henchmanPending = { hero: heroWindow.id, revision }
    heroOrders.commandHenchman(command, heroWindow.id, { ...order, revision })
    render()
  }

  return performAction
}

export function decodeHenchmanAction({
  henchmanAction,
  henchmanSlot,
  henchmanCreature,
}: DOMStringMap): HeroHenchmanAction | undefined {
  const action = Number(henchmanAction)
  switch (action) {
    case CHOOSE_HENCHMAN: {
      const slot = Number(henchmanSlot)
      const creature = Number(henchmanCreature)

      return { kind: 'choose', slot, creature }
    }
    case DISMISS_HENCHMAN:
      return { kind: 'dismiss' }
    case RESURRECT_HENCHMAN:
      return { kind: 'resurrect' }
    case EQUIP_BANNER:
      return { kind: 'equipBanner' }
    case CHANGE_BANNER_STYLE: {
      const slot = Number(henchmanSlot)

      return { kind: 'style', slot }
    }
    case RETURN_BANNER:
      return { kind: 'returnBanner' }
    case GIVE_HELD_BANNER:
      return { kind: 'giveHeldBanner' }
    default:
      return undefined
  }
}
