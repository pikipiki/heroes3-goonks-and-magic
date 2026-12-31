import { createAimPanel } from './battle-aim-panel.mjs'
import { facesRight } from './battle-aim-troops.mjs'
import { battleAim } from './battle-aim.mjs'
import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { createBattleSight } from './battle-relief-sight.mjs'
import { needsWholeField, restZoom } from './battle-rest-zoom.mjs'
import { restPlace, shotFor } from './battle-shots.mjs'
import type { BattleAim } from './battle-aim.types.mjs'
import type {
  BattleReliefMarks,
  BattleReliefView,
  BattleSightView,
  BattleWatch,
  ShownAim,
  SightHold,
} from './battle-relief.types.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type {
  BattlePlacement,
  BattleReading,
  BattleSight,
} from './relief/contracts/battle.types.mjs'

const SIEGE_LIMITS = { lowest: -88, highest: 62 }

function holdOf(
  { state, isActing }: BattleReliefView,
  duel: BattleAim | undefined,
): SightHold {
  if (duel) {
    return 'aim'
  }

  const isChoosing = !isActing && state.canAct === true

  return isChoosing ? 'free' : 'held'
}

function createCameraman({
  centreOn,
  zoom,
  zoomTo,
  turn,
  next,
}: BattleSightView): Pick<BattleWatch, 'forget'> & {
  readonly film: (
    view: BattleReliefView,
    duel: BattleAim | undefined,
    isSiege: boolean,
  ) => BattleSight
} {
  let wasClose: boolean | undefined
  let keptZoom: number | undefined
  let followed: number | undefined

  function forget(): void {
    wasClose = undefined
    keptZoom = undefined
    followed = undefined
  }

  function frame(view: BattleReliefView): boolean {
    const isChanged = view.isClose !== wasClose
    const isWhole = needsWholeField(view)

    if (isChanged) {
      wasClose = view.isClose
      zoomTo(restZoom(view.isClose))
    }

    if (isWhole && keptZoom === undefined) {
      keptZoom = zoom()
      zoomTo(1)

      return true
    }

    if (!isWhole && keptZoom !== undefined) {
      zoomTo(keptZoom)
      keptZoom = undefined

      return true
    }

    return isChanged
  }

  function film(
    view: BattleReliefView,
    duel: BattleAim | undefined,
    isSiege: boolean,
  ): BattleSight {
    const { state, sprites, isActing } = view
    const hold = holdOf(view, duel)
    const isChanged = frame(view)

    function placeOf(stack: number | undefined): BattlePoint | undefined {
      return sprites.find(({ bounds }) => bounds.stackId === stack)?.place
    }

    const wanted = hold === 'free' ? state.activeStack : undefined
    const active = placeOf(wanted)

    const isNewView = isChanged || wanted !== followed

    if (active && isNewView) {
      centreOn(active, restPlace(isSiege, Boolean(state.tacticsMode)))
    }

    followed = wanted

    const action = isActing ? view.action : undefined
    const scene = { state, duel, action, isSiege, turn: turn(), placeOf }

    return next(shotFor(scene), hold)
  }

  return { forget, film }
}

export function createBattleWatch(): BattleWatch {
  const sight = createBattleSight()
  const cameraman = createCameraman(sight)
  const panel = createAimPanel(battleAim)
  let marks: BattleReliefMarks | undefined
  let isFacingRight: boolean | undefined

  function rest(): void {
    battleAim.rest()
    panel.close()
  }

  function forget(): void {
    rest()
    isFacingRight = undefined
    sight.reset()
    cameraman.forget()
  }

  function follow(
    view: BattleReliefView,
    siege: BattleReading['siege'],
  ): ShownAim {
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

  function observe(placement: BattlePlacement): void {
    sight.observe(placement)
  }

  return { rest, forget, follow, observe }
}
