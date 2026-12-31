import { nearestSide } from './battle-aim-sides.mjs'
import {
  chosenSide,
  duelWith,
  enemyNear,
  isSameDuel,
  keepSide,
} from './battle-duel.mjs'
import { sendPointer } from './engine/engine-gate.mjs'
import { createStateStore } from './engine/state-store.mjs'
import type {
  AimStore,
  BattleAim,
  BattleAimTool,
  ShownDuel,
} from './battle-aim.types.mjs'
import type { BattlePointChoice } from './battle-point-choice.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'

const HOVER = 0
const FINGER = 24
const SAME_UNIT = 16
const SAME_CELL = 30
const CANCELLED: BattlePointChoice = { kind: 'aimed', point: null }
const HIDDEN: ShownDuel = {
  isShown: false,
  state: undefined,
  point: undefined,
}

function hoverEngine(point: BattlePoint): void {
  sendPointer(point, HOVER)
}

function createAimStore(hover: (point: BattlePoint) => void): AimStore {
  const store = createStateStore<BattleAim | undefined>(undefined)

  function pointAtSide(): number | undefined {
    const duel = store.read()
    const side = duel && chosenSide(duel)

    if (side) {
      hover(side.hover)
    }

    return side?.targetHex ?? duel?.targetHex
  }

  function receive(next: BattleAim | undefined): void {
    const before = store.read()

    if (before || next) {
      store.publish(next && keepSide(next, before))
    }

    if (next && !isSameDuel(before, next)) {
      pointAtSide()
    }
  }

  function chooseRank(rank: number): void {
    const duel = store.read()
    const isOther = duel?.sides[rank] !== undefined && duel.rank !== rank

    if (duel && isOther) {
      store.publish({ ...duel, rank })
      pointAtSide()
    }
  }

  return { source: store, pointAtSide, receive, chooseRank }
}

function chooseAround(
  duel: BattleAim,
  point: BattlePoint,
  { chooseRank }: AimStore,
): BattlePointChoice {
  const touched = duel.sides.findIndex(({ cells }) => {
    return cells.some((cell) => {
      return Math.hypot(cell.x - point.x, cell.y - point.y) < FINGER
    })
  })

  if (touched < 0) {
    return CANCELLED
  }

  const place = { x: duel.target.x, y: duel.target.y }

  chooseRank(touched)

  return { kind: 'aimed', point: place }
}

function chooseEnemy(
  next: BattleAim,
  { source, receive, pointAtSide }: AimStore,
  isDirect: boolean,
): BattlePointChoice {
  const place = { x: next.target.x, y: next.target.y }

  if (isDirect) {
    receive(next)
  }

  if (!isSameDuel(source.read(), next)) {
    return { kind: 'aimed', point: place }
  }

  const cell = pointAtSide()

  return {
    kind: 'ordered',
    order: 'action',
    point: place,
    hex: cell,
    moving: false,
  }
}

export function createBattleAim(hover = hoverEngine): BattleAimTool {
  const store = createAimStore(hover)
  const { source, receive, chooseRank, pointAtSide } = store
  let shown = HIDDEN

  function follow(
    state: BattleState,
    selected: BattlePoint | null | undefined,
  ): BattleAim | undefined {
    if (state !== shown.state || selected !== shown.point) {
      const target = selected && enemyNear(state, selected, SAME_UNIT)

      shown = { isShown: true, state, point: selected }
      receive(target ? duelWith(state, target) : undefined)
    }

    return source.read()
  }

  function rest(): void {
    shown = HIDDEN
    receive(undefined)
  }

  function isShown(): boolean {
    return shown.isShown
  }

  function isAimedAt(point: BattlePoint): boolean {
    const { point: aimed } = shown

    return aimed?.x === point.x && aimed.y === point.y
  }

  function keepAimed(point: BattlePoint): BattlePoint {
    const aimed = shown.point ?? point
    const distance = Math.hypot(aimed.x - point.x, aimed.y - point.y)

    return distance < SAME_CELL ? aimed : point
  }

  function step(distance: number): void {
    const { sides, rank } = source.read() ?? { sides: [], rank: 0 }

    chooseRank((rank + distance + sides.length) % sides.length)
  }

  function lead(point: BattlePoint): void {
    chooseRank(nearestSide(source.read()?.sides ?? [], point))
  }

  function choose(
    state: BattleState,
    point: BattlePoint,
    isDirect = false,
  ): BattlePointChoice | undefined {
    if (!shown.isShown) {
      return undefined
    }

    const target = enemyNear(state, point, FINGER)

    if (target) {
      const next = duelWith(state, target)

      return next && chooseEnemy(next, store, isDirect)
    }

    const duel = source.read()

    return duel && chooseAround(duel, point, store)
  }

  return {
    source,
    follow,
    rest,
    isShown,
    isAimedAt,
    keepAimed,
    choose,
    lead,
    step,
    prepareStrike: pointAtSide,
  }
}

export const battleAim = createBattleAim()
