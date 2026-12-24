import {
  heroArmyOf,
  heroOf,
  isOwned,
  selectedTroop,
  translated,
} from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'
const halfOf = (count) => Math.max(1, Math.floor(count / 2))
function showMoved(session, army, from, slot) {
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
function createSplitActions(session, render) {
  return {
    changeSplit(delta) {
      const unit = selectedTroop(session, heroArmyOf(session))
      if (!unit || unit.count <= 1) return
      session.splitAmount = Math.max(
        1,
        Math.min(unit.count - 1, session.splitAmount + delta),
      )
      render()
    },
    typeSplit(amount) {
      const unit = selectedTroop(session, heroArmyOf(session))
      const valid = Number.isInteger(amount) && amount >= 1
      if (unit && valid && amount < unit.count) session.splitAmount = amount
    },
    toggleSplit(active) {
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
}) {
  const openDetails = (army, slot) => command(41, army.id, slot)
  function moveTroop(army, from, slot) {
    const { splitActive, splitAmount } = session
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
      command(11, army.id, from, army.id, slot, splitAmount)
    } else {
      if (showMoved(session, army, from, slot)) forgetSignature()
      session.armySlot = null
      command(10, army.id, from, army.id, slot, 0)
    }
    if (session.state.mode === 'hero') render()
  }
  function selectFirst(slot, count) {
    session.armySlot = slot
    session.splitActive = false
    session.splitAmount = halfOf(count)
    render()
  }
  function pressSelected(army, slot) {
    if (!isOwned(heroOf(session))) {
      openDetails(army, slot)
      return
    }
    session.armySlot = null
    session.splitActive = false
    render()
  }
  return {
    pressSlot(slot, onPortrait) {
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
