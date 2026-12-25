import { armyOrders } from './engine/army-orders.mjs'
import {
  heroArmyOf,
  heroOf,
  isOwned,
  selectedTroop,
  translated,
} from './hero-sheet-data.mjs'
import type { HeroArmy, HeroSession } from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'

export interface ArmyActionOptions {
  readonly session: HeroSession
  readonly command: (action: number, ...values: number[]) => void
  readonly notify: (message: string) => void
  readonly render: () => void
  readonly forgetSignature: () => void
}

const halfOf = (count: number) => Math.max(1, Math.floor(count / 2))

function showMoved(
  session: HeroSession,
  army: HeroArmy,
  from: number,
  slot: number,
) {
  const { state } = session
  const slots = [...required(army.slots, 'army slots')]
  const target = slots[slot] || null
  const moving = slots[from]
  if (!moving || moving.id === target?.id) return false

  slots[slot] = moving
  slots[from] = target
  const armies = required(state.armies, 'armies').map((entry) =>
    entry === army ? { ...entry, slots } : entry,
  )
  session.state = { ...state, armies }

  return true
}

function createSplitActions(session: HeroSession, render: () => void) {
  return {
    changeSplit(delta: number) {
      const unit = selectedTroop(session, heroArmyOf(session))
      if (!unit || unit.count <= 1) return

      session.splitAmount = Math.max(
        1,
        Math.min(unit.count - 1, session.splitAmount + delta),
      )
      render()
    },
    typeSplit(amount: number) {
      const unit = selectedTroop(session, heroArmyOf(session))
      const valid = Number.isInteger(amount) && amount >= 1
      if (unit && valid && amount < unit.count) session.splitAmount = amount
    },
    toggleSplit(active: boolean) {
      session.splitActive = active
      const unit = selectedTroop(session, heroArmyOf(session))
      if (unit) session.splitAmount = halfOf(unit.count)

      render()
    },
  }
}

export function createArmyActions({
  command,
  forgetSignature,
  notify,
  render,
  session,
}: ArmyActionOptions) {
  const openDetails = (army: HeroArmy, slot: number) =>
    armyOrders.inspectTroop(command, army.id, slot)

  function moveTroop(army: HeroArmy, from: number, slot: number) {
    const { splitActive, splitAmount } = session
    const source = { armyId: army.id, slot: from }
    const destination = { armyId: army.id, slot }
    if (splitActive && splitAmount > 0) {
      const target = army.slots?.[slot]
      const moving = selectedTroop(session, army)
      if (target && moving && target.id !== moving.id) {
        notify(
          translated(
            'Choose an empty slot to split.',
            'Choisis un emplacement libre pour scinder.',
          ),
        )

        return
      }

      session.armySlot = null
      session.splitActive = false
      armyOrders.splitTroop(command, source, destination, splitAmount)
    } else {
      if (showMoved(session, army, from, slot)) forgetSignature()

      session.armySlot = null
      armyOrders.moveTroop(command, source, destination)
    }

    if (session.state.mode === 'hero') render()
  }

  function selectFirst(slot: number, count: number) {
    session.armySlot = slot
    session.splitActive = false
    session.splitAmount = halfOf(count)
    render()
  }

  function pressSelected(army: HeroArmy, slot: number) {
    if (!isOwned(heroOf(session))) {
      openDetails(army, slot)

      return
    }

    session.armySlot = null
    session.splitActive = false
    render()
  }

  return {
    pressSlot(slot: number, onPortrait: boolean) {
      const army = heroArmyOf(session)
      if (!army) return

      const unit = army.slots?.[slot]
      const owned = isOwned(heroOf(session))
      const { armySlot, state } = session
      if (!owned && unit && onPortrait) {
        session.armySlot = slot
        openDetails(army, slot)
      } else if (armySlot === null) {
        if (unit) selectFirst(slot, unit.count)
      } else if (armySlot === slot) pressSelected(army, slot)
      else if (owned && state.turn) moveTroop(army, armySlot, slot)
      else if (unit) {
        session.armySlot = slot
        render()
      }
    },
    showDetails() {
      const army = heroArmyOf(session)
      const { armySlot } = session
      if (army && armySlot !== null && selectedTroop(session, army))
        openDetails(army, armySlot)
    },
    ...createSplitActions(session, render),
  }
}

export type ArmyActions = ReturnType<typeof createArmyActions>
