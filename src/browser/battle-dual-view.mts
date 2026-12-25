import { paintBattleAction } from './battle-director.mjs'
import { portraitBattleSplit } from './battle-dual-geometry.mjs'
import { bindProjectionInput } from './battle-dual-input.mjs'
import type {
  BattleFocusRequest,
  ProjectionInput,
} from './battle-dual-input.mjs'
import { paintBattleFloor } from './battle-floor.mjs'
import {
  battleGuidance,
  paintActiveCreature,
  paintMeleeTargets,
  paintSelectedTile,
  paintShotTargets,
  paintSpellTargets,
} from './battle-guidance.mjs'
import { paintSiegeTargets } from './battle-siege.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { FittedLayout, LayoutRegion } from './mobile-layout.mjs'
import { createCanvasSizer } from './mobile-render.mjs'
import { required } from './required-value.mjs'
import { enemyLossDescription, paintEnemyLosses } from './ui/battle-losses.mjs'
import { uiText } from './ui/primitives.mjs'

export {
  battleOverviewPoint,
  fitBattleDetail,
  overviewCreature,
  portraitBattleSplit,
} from './battle-dual-geometry.mjs'

type BattleTracking = Parameters<typeof paintBattleAction>[1]

interface DualViewOptions {
  readonly root: HTMLElement
  readonly scene: HTMLElement
  readonly getState: () => BattleState
  readonly getView?: () => string
  readonly onFocus: BattleFocusRequest
}

interface Projection {
  readonly strategic: HTMLElement
  readonly canvas: HTMLCanvasElement
  readonly closeTag: HTMLElement
  readonly description: HTMLElement
  readonly ctx: CanvasRenderingContext2D | null
}

interface BoundProjection extends Projection {
  readonly unbind: () => void
}

interface OverviewOrder {
  readonly selected: BattlePoint | null | undefined
  readonly view: BattleTracking
  readonly isMove: boolean
}

export interface BattleDualView {
  readonly active: boolean
  readonly sync: () => boolean
  readonly paint: (
    original: HTMLCanvasElement,
    detail: LayoutRegion | null | undefined,
    selected: BattlePoint | null | undefined,
    view: BattleTracking,
    isMove?: boolean,
  ) => void
}

function loadStylesheet() {
  const stylesheet = document.createElement('link')
  stylesheet.rel = 'stylesheet'
  stylesheet.href = new URL('./battle-dual-view.css', import.meta.url).href
  document.head.append(stylesheet)
}

function createTag(owner: Document, name: string, text: string): HTMLElement {
  const tag = owner.createElement('div')
  tag.className = `battle-view-tag ${name}`
  tag.setAttribute('aria-hidden', 'true')
  tag.textContent = text

  return tag
}

function createProjection(scene: HTMLElement): Projection {
  const owner = scene.ownerDocument
  const strategic = owner.createElement('section')
  strategic.className = 'battle-strategic-view'
  strategic.setAttribute('aria-label', 'Vue stratégique du combat')
  const canvas = owner.createElement('canvas')
  canvas.id = 'battle-strategic-scene'
  canvas.setAttribute(
    'aria-label',
    'Écran d’action. Touchez une case ou une cible pour préparer une action.',
  )
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'group')
  strategic.append(canvas, createTag(owner, 'action-tag', '⚔️ Action screen'))
  const closeTag = createTag(owner, 'close-tag', '🎥 Follow camera')
  const description = owner.createElement('div')
  description.id = 'battle-detail-description'
  description.className = 'battle-detail-description'
  scene.before(strategic, closeTag, description)
  const ctx = canvas.getContext('2d')

  return { strategic, canvas, closeTag, description, ctx }
}

function bindProjection(
  scene: HTMLElement,
  input: ProjectionInput,
): BoundProjection {
  const created = createProjection(scene)
  const unbind = bindProjectionInput(created.canvas, input)
  scene.setAttribute('aria-describedby', created.description.id)

  return { ...created, unbind }
}

function overviewLayout(width: number, height: number): FittedLayout {
  const scale = Math.min(width / 800, height / 555)

  return {
    x: 0,
    y: 0,
    w: 800,
    h: 555,
    scale,
    dx: (width - 800 * scale) / 2,
    dy: Math.max(0, (height - 555 * scale) / 2),
  }
}

function paintOverview(
  ctx: CanvasRenderingContext2D,
  original: HTMLCanvasElement,
  state: BattleState,
  layout: FittedLayout,
  { selected, view, isMove }: OverviewOrder,
) {
  const { dx: left, dy: top, scale } = layout
  ctx.drawImage(
    original,
    0,
    0,
    original.width,
    (original.height * 555) / 600,
    left,
    top,
    800 * scale,
    555 * scale,
  )
  const guidance = battleGuidance(state)
  paintBattleFloor(ctx, state, layout)
  paintSiegeTargets(ctx, state, (cell) => ({
    x: left + (cell.x - layout.x) * scale,
    y: top + (cell.y - layout.y) * scale,
  }))
  paintShotTargets(ctx, guidance.shotTargets, layout)
  paintMeleeTargets(ctx, guidance.meleeTargets, layout)
  paintActiveCreature(ctx, guidance, layout)
  if (!view?.preview) paintBattleAction(ctx, view, layout)

  const friendly = guidance.beneficialTargets ?? []
  const legal = new Set([...guidance.spellTargets, ...friendly])
  paintSpellTargets(ctx, [...legal], layout)
  paintSpellTargets(ctx, guidance.invalidSpellTargets, layout, true)
  if (selected) paintSelectedTile(ctx, selected, layout, state, isMove)

  paintEnemyLosses(ctx, state, layout)
}

const overviewLabel = (state: BattleState) =>
  [
    uiText(
      'Action view. Tap a hex or a target to prepare an action.',
      'Écran d’action. Touchez une case ou une cible pour préparer une action.',
    ),
    enemyLossDescription(state),
  ]
    .filter(Boolean)
    .join(' ')

function portraitSplit(root: HTMLElement) {
  const { clientWidth, clientHeight } = root
  const playArea = root.querySelector('.mobile-play')
  const available = clientHeight || globalThis.window?.innerHeight || 700
  const height = playArea?.clientHeight || Math.max(0, available - 240)
  const split = portraitBattleSplit(clientWidth || 390, height)

  return clientWidth <= clientHeight ? split : null
}

function reserveOverview(root: HTMLElement, overview: number) {
  const name = '--battle-overview-height'
  const height = `${overview}px`
  if (root.style.getPropertyValue(name) !== height)
    root.style.setProperty(name, height)
}

export function createBattleDualView({
  root,
  scene,
  getState,
  getView = () => 'whole',
  onFocus,
}: DualViewOptions): BattleDualView {
  loadStylesheet()
  const surfaceSize = createCanvasSizer()
  let projection: BoundProjection | undefined
  let currentLayout: FittedLayout | null = null
  let lastDetail: LayoutRegion | null = null

  const input: ProjectionInput = {
    getState,
    onFocus,
    getLayout: () => currentLayout,
    getDetail: () => lastDetail,
  }

  function unmount({ unbind, ...created }: BoundProjection) {
    unbind()
    scene.removeAttribute('aria-describedby')
    surfaceSize.release(created.canvas)
    created.strategic.remove()
    created.closeTag.remove()
    created.description.remove()
  }

  function show() {
    const view = getView()
    const split = portraitSplit(root)
    const shown =
      getState().mode === 'battle' && view === 'whole' ? split : null
    if (shown) reserveOverview(root, shown.overview)

    if (root.dataset.battleDualMode) delete root.dataset.battleDualMode

    const mode = shown ? 'dual' : 'native'
    if (root.dataset.battleLayout !== mode) root.dataset.battleLayout = mode

    if (shown) projection ??= bindProjection(scene, input)
    else if (projection) {
      unmount(projection)
      projection = undefined
    }

    return projection
  }

  const paint: BattleDualView['paint'] = (
    original,
    detail,
    selected,
    view,
    isMove = true,
  ) => {
    const shown = show()
    if (!shown) return

    const { canvas, description } = shown
    const text =
      view?.label || 'Vue rapprochée · Choisissez une case ou une cible'
    if (description.textContent !== text) description.textContent = text

    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return

    const density = Math.min(devicePixelRatio || 1, 2)
    const pixels = surfaceSize.fit(canvas, clientWidth, clientHeight, density)
    const ctx = required(shown.ctx, 'battle drawing surface')
    ctx.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    ctx.clearRect(0, 0, clientWidth, clientHeight)
    currentLayout = overviewLayout(clientWidth, clientHeight)
    const state = getState()
    paintOverview(ctx, original, state, currentLayout, {
      selected,
      view,
      isMove,
    })
    canvas.setAttribute('aria-label', overviewLabel(state))
    if (detail) lastDetail = detail
  }

  return {
    sync: () => !!show(),
    paint,
    get active() {
      return !!projection
    },
  }
}
