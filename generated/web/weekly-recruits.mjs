import { readWeeklyRecruits } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { gameDate } from './game-calendar.mjs'
import { showWeeklyRecruits } from './ui/mui-runtime.mjs'
const NOTHING_RECEIVED = {
  recruits: {},
  daysLeft: 0,
  townId: undefined,
}
function signatureOf(frame) {
  return JSON.stringify([
    frame.weeklyRecruitsReady,
    frame.day,
    frame.armyTownId,
    frame.monsterWeekDetails,
    frame.towns,
  ])
}
export function createWeeklyRecruits(body) {
  const state = createStateStore(NOTHING_RECEIVED)
  let signature = ''
  function chooseTown(townId) {
    state.publish({ ...state.read(), townId })
  }
  function update(frame) {
    const received = signatureOf(frame)
    if (received === signature) {
      return
    }
    signature = received
    const recruits = readWeeklyRecruits(frame)
    if (recruits) {
      const daysLeft = gameDate(recruits.day)?.untilNextWeek ?? 0
      state.publish({ ...state.read(), recruits, daysLeft })
    }
  }
  function open(frame) {
    signature = ''
    state.publish(NOTHING_RECEIVED)
    update(frame)
    const current = state.read()
    state.publish({ ...current, townId: current.recruits.armyTownId })
    showWeeklyRecruits(body, { state, chooseTown })
  }
  return { open, update }
}
