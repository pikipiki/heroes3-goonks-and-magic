import type { BattleBox, BattlePoint } from '../battle-state.mjs'

export interface CounterBox extends BattleBox {
  readonly stackId: number | undefined
}

export interface SizedLoss {
  readonly unit: { readonly stackId?: number }
  readonly w: number
  readonly h: number
}

export type PlacedLoss<Loss extends SizedLoss> = Loss &
  BattlePoint & { readonly side: string; readonly badge: CounterBox }

export interface LossLayout<Loss extends SizedLoss> {
  readonly placed: readonly PlacedLoss<Loss>[]
  readonly hidden: readonly Loss[]
}

interface PendingLoss<Loss extends SizedLoss> {
  readonly entry: Loss
  readonly choices: readonly PlacedLoss<Loss>[]
}

const SEARCH_BUDGET = 12000

export function overlaps(
  first: BattleBox,
  second: BattleBox,
  gap = 2,
): boolean {
  return (
    first.x < second.x + second.w + gap &&
    first.x + first.w + gap > second.x &&
    first.y < second.y + second.h + gap &&
    first.y + first.h + gap > second.y
  )
}

const byStack = (first: SizedLoss, second: SizedLoss) =>
  Number(first.unit.stackId) - Number(second.unit.stackId)

function placesAround(
  badge: CounterBox,
  size: SizedLoss,
): Map<string, BattlePoint> {
  const middle = badge.y + (badge.h - size.h) / 2
  const center = badge.x + (badge.w - size.w) / 2
  const below = badge.y + badge.h + 1
  const above = badge.y - size.h - 1
  const places = new Map([
    ['right', { x: badge.x + badge.w + 1, y: middle }],
    ['left', { x: badge.x - size.w - 1, y: middle }],
    ['below', { x: center, y: below }],
    ['above', { x: center, y: above }],
  ])
  const rows: [string, number][] = [
    ['below', below],
    ['above', above],
  ]
  for (const [side, top] of rows)
    for (let offset = 0; offset <= Math.ceil(size.w + badge.w - 2); offset += 2)
      places.set(`${side}-${offset}`, {
        x: badge.x - size.w + 1 + offset,
        y: top,
      })

  return places
}

function choicesFor<Loss extends SizedLoss>(
  entry: Loss,
  bounds: BattleBox,
  counters: readonly CounterBox[],
  previousSide: string | undefined,
): PlacedLoss<Loss>[] {
  const badge = counters.find(({ stackId }) => stackId === entry.unit.stackId)
  if (!badge) return []

  const places = placesAround(badge, entry)
  const sides = new Set(places.keys())
  const order = previousSide ? new Set([previousSide, ...sides]) : sides

  return [...order].flatMap((side) => {
    const place = places.get(side)
    if (!place) return []

    const choice = { ...entry, ...place, side, badge }
    const inside =
      choice.x >= bounds.x &&
      choice.y >= bounds.y &&
      choice.x + choice.w <= bounds.x + bounds.w &&
      choice.y + choice.h <= bounds.y + bounds.h

    return inside && !counters.some((counter) => overlaps(choice, counter, 0))
      ? [choice]
      : []
  })
}

function placeTogether<Loss extends SizedLoss>(
  pending: readonly PendingLoss<Loss>[],
): readonly PlacedLoss<Loss>[] {
  let best: readonly PlacedLoss<Loss>[] = []
  let budget = SEARCH_BUDGET

  const complete = () => best.length === pending.length

  const visit = (
    waiting: readonly PendingLoss<Loss>[],
    placed: readonly PlacedLoss<Loss>[],
  ) => {
    if (placed.length > best.length) best = placed

    const [next, ...others] = waiting
      .map((loss) => ({
        ...loss,
        free: loss.choices.filter(
          (choice) => !placed.some((taken) => overlaps(choice, taken, 0)),
        ),
      }))
      .sort(
        (first, second) =>
          first.free.length - second.free.length ||
          byStack(first.entry, second.entry),
      )
    if (!next) return

    budget -= 1
    if (budget === 0 || complete()) return

    for (const choice of next.free) {
      visit(others, [...placed, choice])
      if (complete() || budget <= 0) return
    }

    if (placed.length + others.length > best.length) visit(others, placed)
  }

  visit(pending, [])

  return best
}

export function layoutCounterLosses<Loss extends SizedLoss>(
  entries: readonly Loss[],
  bounds: BattleBox,
  counters: readonly CounterBox[],
  previous: readonly PlacedLoss<Loss>[] = [],
): LossLayout<Loss> {
  const sides = new Map(previous.map(({ unit, side }) => [unit.stackId, side]))
  const pending = [...entries].sort(byStack).map((entry) => ({
    entry,
    choices: choicesFor(entry, bounds, counters, sides.get(entry.unit.stackId)),
  }))
  const placed = placeTogether(pending)
  const shown = new Set(placed.map(({ unit }) => unit.stackId))

  return {
    placed,
    hidden: entries.filter(({ unit }) => !shown.has(unit.stackId)),
  }
}
