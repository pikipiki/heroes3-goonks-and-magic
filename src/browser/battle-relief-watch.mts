import { createAimPanel } from './battle-aim-panel.mjs'
import { facesRight } from './battle-aim-troops.mjs'
import { battleAim } from './battle-aim.mjs'
import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { createBattleSight } from './battle-relief-sight.mjs'
import type { BattleAim } from './battle-aim.types.mjs'
import type {
  BattleReliefMarks,
  BattleReliefView,
  BattleSightView,
  BattleWatch,
  CloserView,
  ShownAim,
  SightRules,
} from './battle-relief.types.mjs'
import type {
  BattlePlacement,
  BattleReading,
} from './relief/contracts/battle.types.mjs'

const CLOSE_SCALE = 1.7
const AIM_SCALES = { strike: 2.8, shot: 1.8 }
const AIM_TURN = -38
const SIEGE_LIMITS = { lowest: -88, highest: 62 }
const WIDE_SIEGE_LIMITS = { lowest: -12, highest: 12 }

function limitsFor(
  siege: BattleReading['siege'],
  isWide: boolean,
): SightRules['limits'] {
  const siegeLimits = isWide ? WIDE_SIEGE_LIMITS : SIEGE_LIMITS

  return siege ? siegeLimits : undefined
}

function showsFighters(
  { width, height, fighting }: BattleReliefView,
  { areas }: BattlePlacement,
): boolean {
  const names = new Set(fighting.map(String))
  const fighters = areas.filter(({ name }) => names.has(name))

  return fighters.every(({ left, right, top: upper, bottom }) => {
    const isAcross = left >= 0 && right <= width
    const isUpright = upper >= 0 && bottom <= height

    return isAcross && isUpright
  })
}

function createCloserView(sight: BattleSightView): CloserView {
  let closeStack: number | undefined
  let aimedStack: number | undefined

  function forget(): void {
    closeStack = undefined
    aimedStack = undefined
  }

  function followAim(duel: BattleAim | undefined, isWide: boolean): void {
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

  function follow(
    view: BattleReliefView,
    placement: BattlePlacement,
    duel: BattleAim | undefined,
  ): void {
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

export function createBattleWatch(): BattleWatch {
  const sight = createBattleSight()
  const closer = createCloserView(sight)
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
    closer.forget()
  }

  function follow(
    { scene, state, selected, isWide }: BattleReliefView,
    siege: BattleReading['siege'],
  ): ShownAim {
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

  function approach(view: BattleReliefView, placement: BattlePlacement): void {
    sight.observe(placement)
    closer.follow(view, placement, battleAim.source.read())
  }

  return { rest, forget, follow, approach }
}
