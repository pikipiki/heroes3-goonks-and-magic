import { isWideFieldShown } from '../battle-wide-shown.mjs'
import { battleCapabilities } from '../battle-phase.mjs'
import { battleLossEstimates } from '../battle-preferences.mjs'
import { required } from '../required-value.mjs'
import type { BattleBox, BattlePoint } from '../battle-state.mjs'
import { layoutCounterLosses } from './battle-loss-layout.mjs'
import type {
  CounterBox,
  LossLayout,
  PlacedLoss,
} from './battle-loss-layout.mjs'
import { uiText } from './primitives.mjs'

import type {
  LossBattle,
  LossDrawing,
  LossUnit,
} from './battle-losses.types.mjs'

export { layoutCounterLosses, overlaps } from './battle-loss-layout.mjs'

export interface LossEstimate {
  readonly unit: LossUnit
  readonly label: string
  readonly kind: 'gain' | 'loss'
}

export interface MeasuredLoss extends LossEstimate {
  readonly w: number
  readonly h: number
}

export interface CoveredArea extends CounterBox {
  readonly kind: string
}

interface FieldSize {
  readonly dx: number
  readonly dy: number
  readonly w: number
  readonly h: number
  readonly scale: number
}

interface ProjectedField extends FieldSize {
  readonly project: (point: BattlePoint) => BattlePoint
}

interface FlatField extends FieldSize, BattlePoint {
  readonly project?: undefined
}

type LossField = ProjectedField | FlatField

interface LossTheme {
  readonly font: string
  readonly height: number
  readonly background: string
  readonly loss: string
  readonly gain: string
  readonly gutter: number
}

let enabled = battleLossEstimates()

const refresh = () => {
  enabled = battleLossEstimates()
}

globalThis.addEventListener?.('goonk-battle-loss-preference', refresh)
globalThis.addEventListener?.('storage', refresh)

function hasNativeLosses(
  { enemy, count, canShootAt, canMeleeAt, attackLosses }: LossUnit,
  activeStack: number | undefined,
): boolean {
  return (
    !!enemy &&
    count !== undefined &&
    count > 0 &&
    !!(canShootAt || canMeleeAt) &&
    !!attackLosses &&
    attackLosses.actor === activeStack &&
    Number.isSafeInteger(attackLosses.min) &&
    Number.isSafeInteger(attackLosses.max) &&
    attackLosses.min >= 0 &&
    attackLosses.max >= attackLosses.min &&
    attackLosses.max <= count
  )
}

export function enemyLossEstimates(
  state: LossBattle,
  show: boolean = enabled,
): LossEstimate[] {
  if (!show || state.mode !== 'battle' || state.animating) return []

  if (state.spellTargeting) return spellUnitEstimates(state)

  if (!battleCapabilities(state).combatReady) return []

  const { activeStack, activeUnit } = state
  const units = state.battleUnits ?? []
  const actor = units.find(({ stackId }) => stackId === activeStack)
  if (!actor || (activeUnit?.controlled ?? !actor.enemy) === false) return []

  return units.flatMap((unit) =>
    unit.attackLosses && hasNativeLosses(unit, activeStack)
      ? [{ unit, label: formatEnemyLosses(unit.attackLosses), kind: 'loss' }]
      : [],
  )
}

function spellChange(unitsDelta: number, hpDelta: number): string {
  if (unitsDelta > 0) return `+${unitsDelta}`

  return unitsDelta === 0 && hpDelta > 0
    ? `+${hpDelta} ${uiText('HP', 'PV')}`
    : `−${Math.abs(unitsDelta)}`
}

export function spellUnitEstimates(state: LossBattle): LossEstimate[] {
  if (!battleCapabilities(state).targeting) return []

  return (state.battleUnits ?? []).flatMap((unit) => {
    const { spellEstimate, count } = unit
    if (!spellEstimate || spellEstimate.spellId !== state.selectedSpellId)
      return []

    const { unitsDelta, hpDelta } = spellEstimate
    if (!Number.isSafeInteger(unitsDelta) || !Number.isSafeInteger(hpDelta))
      return []

    if (unitsDelta < 0 && count !== undefined && -unitsDelta > count) return []

    if (unitsDelta === 0 && hpDelta === 0) return []

    const gains = unitsDelta > 0 || (unitsDelta === 0 && hpDelta > 0)

    return [
      {
        unit,
        label: spellChange(unitsDelta, hpDelta),
        kind: gains ? 'gain' : 'loss',
      },
    ]
  })
}

export function formatEnemyLosses({
  min,
  max,
}: {
  readonly min: number
  readonly max: number
}): string {
  return min === max ? `−${min}` : `−${min}–${max}`
}

export function enemyLossDescription(state: LossBattle): string {
  const entries = enemyLossEstimates(state)
  if (!entries.length) return ''

  const title = state.spellTargeting
    ? uiText(
        'Estimated spell effect on each target (random effects excluded): ',
        'Effet du sort estimé sur chaque cible (hors effets aléatoires) : ',
      )
    : uiText(
        'Estimated enemy casualties per strike (random effects excluded): ',
        'Pertes ennemies estimées par frappe (hors effets aléatoires) : ',
      )

  return (
    title +
    entries.map(({ unit, label }) => `${unit.name} : ${label}`).join('; ')
  )
}

const themes = new WeakMap<HTMLCanvasElement, LossTheme>()
const layouts = new WeakMap<
  HTMLCanvasElement,
  { readonly signature: string; readonly result: LossLayout<MeasuredLoss> }
>()

function themeOf(ctx: LossDrawing): LossTheme {
  const { canvas } = ctx
  const known = canvas && themes.get(canvas)
  if (known) return known

  const css = canvas && globalThis.getComputedStyle?.(canvas)

  const token = (name: string, fallback: string) =>
    css?.getPropertyValue(`--ui-${name}`).trim() || fallback

  const font = token('font-body-small', ctx.font).replace(/\/[\d.]+(?:px)?/, '')
  const theme = {
    font,
    height: (Number.parseFloat(font.match(/([\d.]+)px/)?.[1] ?? '') || 12) + 6,
    background: token('surface', '#1e140c'),
    loss: token('error', '#ffb4ab'),
    gain: token('success', '#b5f07a'),
    gutter: Number.parseFloat(token('space-2', '8px')) || 8,
  }
  if (css) themes.set(canvas, theme)

  return theme
}

function projectionOf(layout: LossField): (point: BattlePoint) => BattlePoint {
  if (layout.project) return layout.project

  return (point) => ({
    x: layout.dx + (point.x - layout.x) * layout.scale,
    y: layout.dy + (point.y - layout.y) * layout.scale,
  })
}

function countersOf(
  units: readonly LossUnit[],
  layout: LossField,
): CounterBox[] {
  const project = projectionOf(layout)

  return units.flatMap(({ stackId, countBounds }) => {
    if (!countBounds) return []

    const { x: left, y: top } = project(countBounds)
    const width = countBounds.w * layout.scale
    const height = countBounds.h * layout.scale

    return [{ stackId, x: left, y: top, w: width, h: height }]
  })
}

function keepUpright(ctx: LossDrawing) {
  const transform = ctx.getTransform?.()
  if (!transform) return

  const mirrored = transform.a < 0 || transform.d < 0
  const turned = Math.abs(transform.b) > 1e-6 || Math.abs(transform.c) > 1e-6
  if (!mirrored && !turned) return

  const surface = required(ctx.canvas && ctx, 'rotated battle canvas')
  const { canvas } = surface
  const { clientWidth, clientHeight } = canvas
  const across = clientWidth
    ? canvas.width / clientWidth
    : Math.hypot(transform.a, transform.b)
  const down = clientHeight
    ? canvas.height / clientHeight
    : Math.hypot(transform.c, transform.d)
  surface.setTransform(across, 0, 0, down, 0, 0)
}

function placeLosses(
  { canvas }: LossDrawing,
  entries: readonly MeasuredLoss[],
  bounds: BattleBox,
  counters: readonly CounterBox[],
): LossLayout<MeasuredLoss> {
  const cached = canvas && layouts.get(canvas)
  const signature = JSON.stringify([
    bounds,
    counters,
    entries.map((entry) => [entry.unit.stackId, entry.label, entry.w, entry.h]),
  ])
  if (cached?.signature === signature) return cached.result

  const result = layoutCounterLosses(
    entries,
    bounds,
    counters,
    cached?.result.placed,
  )
  if (canvas) layouts.set(canvas, { signature, result })

  return result
}

function paintLabels(
  ctx: LossDrawing,
  placed: readonly PlacedLoss<MeasuredLoss>[],
  bounds: BattleBox,
  theme: LossTheme,
) {
  ctx.beginPath()
  ctx.rect(bounds.x, bounds.y, bounds.w, bounds.h)
  ctx.clip()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const place of placed) {
    ctx.globalAlpha = 0.94
    ctx.fillStyle = theme.background
    ctx.fillRect(place.x, place.y, place.w, place.h)
    ctx.globalAlpha = 1
    ctx.fillStyle = place.kind === 'gain' ? theme.gain : theme.loss
    ctx.fillText(place.label, place.x + place.w / 2, place.y + place.h / 2)
  }
}

export function paintEnemyLosses(
  ctx: LossDrawing,
  state: LossBattle,
  layout: LossField,
  {
    occlusion = [],
    counters = occlusion.filter(({ kind }) => kind === 'count'),
  }: {
    readonly occlusion?: readonly CoveredArea[]
    readonly counters?: readonly CounterBox[]
  } = {},
): readonly PlacedLoss<MeasuredLoss>[] {
  if (!layout.project && isWideFieldShown()) {
    return []
  }

  const units = state.battleUnits ?? []
  const forecasts = enemyLossEstimates(state)
  if (!forecasts.length) return []

  const theme = themeOf(ctx)
  const bounds = {
    x: layout.dx + theme.gutter,
    y: layout.dy + 1,
    w: Math.max(0, layout.w * layout.scale - 2 * theme.gutter),
    h: layout.h * layout.scale - 2,
  }
  const boxes = counters.length ? counters : countersOf(units, layout)
  ctx.save()
  keepUpright(ctx)
  const zoom = Math.min(1, (boxes[0]?.h || 13) / 13)
  ctx.font = theme.font.replace(
    /([\d.]+)px/,
    (_match, size: string) => `${Number(size) * zoom}px`,
  )
  ctx.direction = 'ltr'
  const entries = forecasts.map((forecast) => {
    const label = `(${forecast.label})`

    return {
      ...forecast,
      label,
      w: Math.ceil(ctx.measureText(label).width) + 2,
      h: (theme.height - 4) * zoom,
    }
  })
  const { placed } = placeLosses(ctx, entries, bounds, boxes)
  paintLabels(ctx, placed, bounds, theme)
  ctx.restore()

  return placed
}
