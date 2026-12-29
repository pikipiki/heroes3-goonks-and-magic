interface ResettableCommand {
  mockClear(): unknown
}

interface SceneEnvironment {
  readonly canvas: unknown
  readonly runtime: {
    readonly _vcmiMobileCommand: ResettableCommand
    readonly _vcmiMobilePointer: ResettableCommand
  }
  runFrame(timestamp: number): void
}

interface BattlePoint {
  readonly x: number
  readonly y: number
}

export function readyStrategicSurface(
  root: HTMLElement,
  width: number,
  height: number,
  top?: number,
  left?: number,
): HTMLCanvasElement

export function openBattleSurface(
  environment: SceneEnvironment,
  root: HTMLElement,
  orientation: 'portrait' | 'landscape',
  state: object,
): HTMLCanvasElement

export function tapBattleCell(
  environment: SceneEnvironment,
  surface: HTMLCanvasElement,
  cell: BattlePoint,
  hold?: number,
): void
