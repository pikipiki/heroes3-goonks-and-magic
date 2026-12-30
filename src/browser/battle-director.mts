import { isPlaced, type PreparedAction } from './battle-action-paint.mjs'
import type { BattlePoint, BattleTarget, BattleUnit } from './battle-state.mjs'
import type { DirectorState } from './battle-director.types.mts'

export { paintBattleAction } from './battle-action-paint.mjs'

interface ResolvedAction extends PreparedAction {
  readonly targets: readonly BattleTarget[]
  readonly path: readonly BattlePoint[]
}

export interface BattleView extends PreparedAction {
  readonly focus: BattlePoint
  readonly points: readonly BattlePoint[]
  readonly manual: boolean
}

const nativeKinds = ['move', 'attack', 'spell']
const meleeDistance = 65
const previewDuration = 5000

const distance = (first: BattlePoint, second: BattlePoint) =>
  Math.hypot(first.x - second.x, first.y - second.y)

function centerOf(points: readonly BattlePoint[]): BattlePoint {
  const across = points.map((point) => point.x)
  const down = points.map((point) => point.y)

  return {
    x: (Math.min(...across) + Math.max(...across)) / 2,
    y: (Math.min(...down) + Math.max(...down)) / 2 - 28,
  }
}

const findActor = (state: DirectorState): BattleUnit =>
  (state.battleUnits || []).find(
    (unit) => unit.stackId === state.activeStack,
  ) ||
  state.focus || { x: 400, y: 277 }

function describeAction(
  state: DirectorState,
  point: BattlePoint | null | undefined,
): PreparedAction {
  const actor = findActor(state)
  const unit = (state.battleUnits || []).find(
    (candidate) => point && distance(candidate, point) < 18,
  )
  const isAttack = unit && unit.stackId !== state.activeStack
  const shot =
    isAttack &&
    (unit.canShootAt === true ||
      (isPlaced(unit) && distance(unit, actor) > meleeDistance))
  const weaponKind = isAttack ? 'attack' : 'move'

  return {
    kind: state.spellTargeting ? 'spell' : weaponKind,
    shot,
    actor,
    targets: isAttack ? [unit] : [],
    destination: point,
    path: state.battleCamera?.previewPath || [],
    preview: true,
  }
}

function resolveActor(
  action: PreparedAction,
  state: DirectorState,
  live: boolean | undefined,
) {
  if (isPlaced(action.actor)) return action.actor

  return live && action.kind === 'spell' ? null : findActor(state)
}

const resolveAction = (
  action: PreparedAction,
  state: DirectorState,
  live: boolean | undefined,
): ResolvedAction => ({
  ...action,
  actor: resolveActor(action, state, live),
  targets: (action.targets || []).filter(isPlaced).map((target) => ({
    ...state.battleUnits?.find((unit) => unit.stackId === target.stackId),
    ...target,
  })),
  path: (action.path || []).filter(isPlaced),
})

function isRangedAction(action: ResolvedAction | null, actor: BattleUnit) {
  if (action?.kind !== 'attack') return false

  const [target] = action.targets

  return Boolean(
    action.shot ||
    action.isRanged ||
    (target &&
      (target.canShootAt ||
        (isPlaced(actor) && distance(target, actor) > meleeDistance))),
  )
}

const isSameUnit = (point: BattleUnit, actor: BattleUnit) =>
  (actor.stackId != null && point.stackId === actor.stackId) ||
  distance(point, actor) < 1

function findPoints(
  action: ResolvedAction | null,
  actor: BattleUnit,
  isRanged: boolean,
): readonly BattleUnit[] {
  if (!action || action.kind === 'move') return [actor]

  if (isRanged) return action.targets.length ? action.targets : [actor]

  const arrival = isPlaced(action.destination) ? action.destination : actor
  const points = action.targets.length ? action.targets : [arrival]

  return action.kind === 'attack' &&
    isPlaced(actor) &&
    !points.some((point) => isSameUnit(point, actor))
    ? [actor, ...points]
    : points
}

function describeView(
  action: ResolvedAction | null,
  isRanged: boolean,
  activeName: string | undefined,
): string {
  const targets = action?.targets || []
  if (action?.kind === 'spell')
    return `${action.label || 'Sort'} · ${targets.length > 1 ? `${targets.length} cibles` : 'Cible du sort'}`

  if (action?.kind === 'attack')
    return `${isRanged ? 'Tir' : 'Attaque'} · ${targets[0]?.name || 'Cible'}`

  if (action?.kind === 'move')
    return action.preview ? 'Destination préparée' : 'Déplacement en cours'

  return `À jouer · ${activeName || 'Créature active'}`
}

function createView(
  state: DirectorState,
  action: ResolvedAction | null,
  manual: BattlePoint | null,
): BattleView {
  const actor = action?.actor || findActor(state)
  const isRanged = isRangedAction(action, actor)
  const points = findPoints(action, actor, isRanged)
  const activeName = actor.name || state.activeUnit?.name

  return {
    ...action,
    focus: manual || centerOf(points),
    points: manual ? [] : points,
    manual: !!manual,
    label: manual
      ? 'Exploration manuelle'
      : describeView(action, isRanged, activeName),
    isRanged,
  }
}

export function createBattleDirector({
  clock = () => performance.now(),
}: { readonly clock?: () => number } = {}) {
  let manual: BattlePoint | null = null
  let pending: (PreparedAction & { readonly until: number }) | null = null
  let sequence: number | null | undefined = null
  let wasBattle = false

  function reset() {
    manual = null
    pending = null
    sequence = null
    wasBattle = false
  }

  function dropExpired(state: DirectorState) {
    if (
      pending &&
      state.activeStack !== undefined &&
      state.activeStack !== pending.actor?.stackId
    )
      pending = null

    if (pending && clock() > pending.until) pending = null
  }

  function frame(
    state: DirectorState,
    selected?: BattlePoint | null,
  ): BattleView {
    if (state.mode !== 'battle') {
      reset()

      return { focus: { x: 400, y: 277 }, points: [], manual: false }
    }

    if (!wasBattle) {
      reset()
      wasBattle = true
    }

    const native = state.battleCamera
    const live =
      native?.active &&
      native.kind !== undefined &&
      nativeKinds.includes(native.kind)
    if (native && native.sequence !== sequence) {
      sequence = native.sequence
      if (live) manual = null

      pending = null
    }

    dropExpired(state)
    const followsNative =
      live || (native?.kind && state.activeStack === undefined)
    const action = followsNative
      ? native
      : pending || (selected ? describeAction(state, selected) : null)

    return createView(
      state,
      action ? resolveAction(action, state, live) : null,
      manual,
    )
  }

  return {
    explore(point: BattlePoint) {
      manual = { ...point }
    },
    follow() {
      manual = null
    },
    reset,
    confirm(state: DirectorState, point?: BattlePoint | null) {
      manual = null
      pending = {
        ...describeAction(state, point),
        until: clock() + previewDuration,
      }
    },
    frame,
  }
}
