import { createAimPanel } from './battle-aim-panel.mjs'
import { facesRight } from './battle-aim-troops.mjs'
import { battleAim } from './battle-aim.mjs'
import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { createBattleSight } from './battle-relief-sight.mjs'
const CLOSE_SCALE = 1.7
const AIM_SCALES = { strike: 2.8, shot: 1.8 }
const AIM_TURN = -38
const SIEGE_LIMITS = { lowest: -88, highest: 62 }
const WIDE_SIEGE_LIMITS = { lowest: -12, highest: 12 }
function limitsFor(siege, isWide) {
  const siegeLimits = isWide ? WIDE_SIEGE_LIMITS : SIEGE_LIMITS
  return siege ? siegeLimits : undefined
}
function showsFighters({ width, height, fighting }, { areas }) {
  const names = new Set(fighting.map(String))
  const fighters = areas.filter(({ name }) => names.has(name))
  return fighters.every(({ left, right, top: upper, bottom }) => {
    const isAcross = left >= 0 && right <= width
    const isUpright = upper >= 0 && bottom <= height
    return isAcross && isUpright
  })
}
function createCloserView(sight) {
  let closeStack
  let aimedStack
  function forget() {
    closeStack = undefined
    aimedStack = undefined
  }
  function followAim(duel, isWide) {
    const wanted = duel?.target.stackId
    if (wanted === aimedStack) {
      return
    }
    aimedStack = wanted
    if (duel) {
      sight.approach(duel.target, AIM_SCALES[duel.kind], isWide ? 0 : AIM_TURN)
    } else {
      sight.stepBack()
    }
  }
  function follow(view, placement, duel) {
    const { state, isClose, isWide } = view
    followAim(duel, isWide)
    if (view.isActing && !showsFighters(view, placement)) {
      sight.showWhole()
    }
    const wanted = isClose ? state.activeStack : undefined
    if (duel || wanted === closeStack) {
      return
    }
    closeStack = wanted
    const active = state.battleUnits?.find(({ stackId }) => stackId === wanted)
    if (isClose && active) {
      sight.approach(active, CLOSE_SCALE)
    } else {
      sight.showWhole()
    }
  }
  return { forget, follow }
}
export function createBattleWatch() {
  const sight = createBattleSight()
  const closer = createCloserView(sight)
  const panel = createAimPanel(battleAim)
  let marks
  let isFacingRight
  function rest() {
    battleAim.rest()
    panel.close()
  }
  function forget() {
    rest()
    isFacingRight = undefined
    sight.reset()
    closer.forget()
  }
  function follow({ scene, state, selected, isWide }, siege) {
    const duel = battleAim.follow(state, selected)
    const target = String(duel?.target.stackId)
    const guide = duel && { target, lead: battleAim.lead }
    const limits = limitsFor(siege, isWide)
    marks ??= createBattleReliefMarks()
    isFacingRight ??= facesRight(state)
    sight.follow(scene, { limits, guide })
    panel.follow(scene, isWide)
    const cells = marks(state, selected, duel)
    const shown = sight.next()
    return { marks: cells, sight: shown, duel, isFacingRight }
  }
  function approach(view, placement) {
    sight.observe(placement)
    closer.follow(view, placement, battleAim.source.read())
  }
  return { rest, forget, follow, approach }
}
