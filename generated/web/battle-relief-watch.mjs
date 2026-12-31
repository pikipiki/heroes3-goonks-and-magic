import { createAimPanel } from './battle-aim-panel.mjs'
import { facesRight } from './battle-aim-troops.mjs'
import { battleAim } from './battle-aim.mjs'
import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { createBattleSight } from './battle-relief-sight.mjs'
import { fieldShot, shotFor } from './battle-shots.mjs'
const CLOSE_ZOOM = 0.6
const SIEGE_LIMITS = { lowest: -88, highest: 62 }
function holdOf({ state, isActing }, duel) {
  if (duel) {
    return 'aim'
  }
  const isChoosing = !isActing && state.canAct === true
  return isChoosing ? 'free' : 'held'
}
function createCameraman({ centreOn, zoomTo, turn, next }) {
  let wasClose = false
  let followed
  function forget() {
    wasClose = false
    followed = undefined
  }
  function film(view, duel, isSiege) {
    const { state, sprites, isActing, isClose } = view
    const hold = holdOf(view, duel)
    const isChanged = isClose !== wasClose
    function placeOf(stack) {
      return sprites.find(({ bounds }) => bounds.stackId === stack)?.place
    }
    if (isChanged) {
      wasClose = isClose
      zoomTo(isClose ? CLOSE_ZOOM : 1)
    }
    const wanted = hold === 'free' ? state.activeStack : undefined
    const active = placeOf(wanted)
    const isNewView = isChanged || wanted !== followed
    if (active && isNewView) {
      centreOn(active, fieldShot(isSiege))
    }
    followed = wanted
    const action = isActing ? view.action : undefined
    const scene = { state, duel, action, isSiege, turn: turn(), placeOf }
    return next(shotFor(scene), hold)
  }
  return { forget, film }
}
export function createBattleWatch() {
  const sight = createBattleSight()
  const cameraman = createCameraman(sight)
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
    cameraman.forget()
  }
  function follow(view, siege) {
    const { scene, state, selected, isWide } = view
    const duel = battleAim.follow(state, selected)
    const target = String(duel?.target.stackId)
    const guide = duel && { target, lead: battleAim.lead }
    const isSiege = siege !== undefined
    marks ??= createBattleReliefMarks()
    isFacingRight ??= facesRight(state)
    sight.follow(scene, { limits: isSiege ? SIEGE_LIMITS : undefined, guide })
    panel.follow(scene, isWide)
    const cells = marks(state, selected, duel)
    const shown = cameraman.film(view, duel, isSiege)
    return { marks: cells, sight: shown, duel, isFacingRight }
  }
  function observe(placement) {
    sight.observe(placement)
  }
  return { rest, forget, follow, observe }
}
