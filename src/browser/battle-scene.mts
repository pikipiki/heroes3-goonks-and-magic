import type {
  BattleCell,
  BattlePoint,
  BattleState,
  BattleUnit,
} from './battle-state.mjs'
import { fitRegion } from './mobile-layout.mjs'
import type {
  FittedLayout,
  LayoutFocus,
  LayoutRegion,
} from './mobile-layout.mjs'

export interface OccludedBox {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export interface EngineFileSystem {
  readFile(path: string, options: { readonly encoding: 'utf8' }): string
  writeFile(path: string, content: string): void
  analyzePath(path: string): { readonly exists: boolean }
}

interface EngineSettings {
  video?: unknown
  battle?: unknown
  gameTweaks?: unknown
}

interface SettingsSection {
  readonly resolution?: unknown
}

type Cells = readonly BattleCell[] | null | undefined

export const NATIVE_BATTLE_REGION: LayoutRegion = { x: 0, y: 0, w: 800, h: 555 }

export function fitNativeBattle(
  width: number,
  height: number,
  focus?: LayoutFocus | null,
  view: string = 'auto',
): FittedLayout {
  const base = Math.min(width / 800, height / 555)
  const close = view === 'close' || (view === 'auto' && height > width)
  const cover = Math.max(width / 800, height / 555)
  return fitRegion(
    width,
    height,
    NATIVE_BATTLE_REGION,
    close ? cover / base : 1,
    focus,
  )
}

export function nativeBattleClose(
  width: number,
  height: number,
  view: string,
): boolean {
  return view === 'close' || (view === 'auto' && height > width)
}

function isCovered(cell: BattleCell, boxes: readonly OccludedBox[]): boolean {
  return boxes.some(
    (box) =>
      cell.x + 22 > box.left &&
      cell.x - 22 < box.right &&
      cell.y + 26 > box.top &&
      cell.y - 26 < box.bottom,
  )
}

function traceHex(
  ctx: CanvasRenderingContext2D,
  cell: BattleCell,
  layout: FittedLayout,
): void {
  BATTLE_HEX_VERTICES.forEach(([offsetX, offsetY], index) => {
    const sceneX = layout.dx + (cell.x + offsetX - layout.x) * layout.scale
    const sceneY = layout.dy + (cell.y + offsetY - layout.y) * layout.scale
    index ? ctx.lineTo(sceneX, sceneY) : ctx.moveTo(sceneX, sceneY)
  })
  ctx.closePath()
}

export function paintMovementRange(
  ctx: CanvasRenderingContext2D,
  cells: Cells,
  layout: FittedLayout,
  units: readonly BattleUnit[] = [],
  occlusion: readonly OccludedBox[] = [],
): void {
  const boxes: OccludedBox[] = units.map((unit) => ({
    left: unit.x - 44,
    right: unit.x + 44,
    top: unit.y - 88,
    bottom: unit.y + 16,
  }))
  boxes.push(...occlusion)
  ctx.save()
  ctx.strokeStyle = '#ffe082'
  ctx.fillStyle = '#f7d77430'
  ctx.lineWidth = 1.5
  for (const cell of cells || []) {
    if (!cell.reachable || isCovered(cell, boxes)) continue
    ctx.beginPath()
    traceHex(ctx, cell, layout)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

export function battleFocus(
  state: BattleState,
  manual?: BattlePoint | null,
  previous?: BattlePoint | null,
): BattlePoint {
  return (
    manual ||
    state.focus ||
    (state.battleUnits || []).find(
      (unit) =>
        state.activeStack !== undefined && unit.stackId === state.activeStack,
    ) ||
    (state.battleUnits || []).find(
      (unit) =>
        state.activeUnit?.id !== undefined &&
        unit.id === state.activeUnit.id &&
        !unit.enemy,
    ) ||
    (state.battleUnits || []).find((unit) => !unit.enemy) ||
    previous || { x: 400, y: 277 }
  )
}

export const BATTLE_HEX_VERTICES: readonly (readonly [number, number])[] = [
  [0, -26],
  [22, -16],
  [22, 16],
  [0, 26],
  [-22, 16],
  [-22, -16],
]

export function paintBattleGrid(
  ctx: CanvasRenderingContext2D,
  cells: Cells,
  layout: FittedLayout,
  units: readonly BattleUnit[] = [],
  occlusion: readonly OccludedBox[] = [],
): void {
  const boxes: OccludedBox[] = units.map((unit) => {
    const occupied = (cells || []).filter((cell) =>
      unit.occupied?.includes(cell.hex),
    )
    const positions = [unit.x, ...occupied.map((cell) => cell.x)]
    return {
      left: Math.min(...positions) - 44,
      right: Math.max(...positions) + 44,
      top: unit.y - 88,
      bottom: unit.y + 16,
    }
  })
  boxes.push(...occlusion)
  ctx.save()
  ctx.beginPath()
  for (const cell of cells || []) {
    if (isCovered(cell, boxes)) continue
    traceHex(ctx, cell, layout)
  }
  ctx.strokeStyle = '#16160ed9'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.strokeStyle = '#f8e8af85'
  ctx.lineWidth = 0.8
  ctx.stroke()
  ctx.restore()
}

function engineSettings(value: unknown): EngineSettings {
  if (typeof value !== 'object' || value === null)
    throw new TypeError('The engine settings must be a JSON object.')
  return value
}

function settingsSection(value: unknown): SettingsSection {
  return Object(value)
}

export function configureMobileBattle(
  engineFiles: EngineFileSystem,
  enabled: unknown,
): void {
  if (!enabled) return
  const path = '/home/web_user/.config/vcmi/settings.json'
  let parsed: unknown = {}
  try {
    const existing = engineFiles.readFile(path, { encoding: 'utf8' })
    if (existing.trim()) parsed = JSON.parse(existing)
  } catch (error) {
    if (engineFiles.analyzePath(path).exists) throw error
  }
  const settings = engineSettings(parsed)
  const video = settingsSection(settings.video)
  settings.video = {
    ...video,
    useHdTextures: false,
    upscalingFilter: 'none',
    resolution: { ...settingsSection(video.resolution), scaling: 100 },
  }
  settings.battle = {
    ...settingsSection(settings.battle),
    cellBorders: false,
    stackRange: false,
    movementHighlightOnHover: false,
    rangeLimitHighlightOnHover: false,
    stickyHeroInfoWindows: false,
    showQueue: false,
    queueSize: 'small',
    queueSmallSlots: 8,
  }
  settings.gameTweaks = {
    ...settingsSection(settings.gameTweaks),
    skipBattleIntroMusic: true,
  }
  engineFiles.writeFile(path, JSON.stringify(settings))
}

export function drawUnit(
  ctx: CanvasRenderingContext2D,
  unit: Pick<BattleUnit, 'stackId'>,
  atlas: CanvasImageSource | null | undefined,
  ids: ReadonlyMap<number | undefined, number> | null | undefined,
  centerX: number,
  centerY: number,
  size: number,
): boolean {
  const index = ids?.get(unit.stackId)
  if (atlas && index !== undefined) {
    ctx.drawImage(
      atlas,
      (index % 8) * 128 + 8,
      Math.floor(index / 8) * 128 + 8,
      112,
      112,
      centerX - size / 2,
      centerY - size / 2,
      size,
      size,
    )
    return true
  }
  return false
}
