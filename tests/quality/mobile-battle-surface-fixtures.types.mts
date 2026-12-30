interface ResettableCommand {
  mockClear(): unknown
}

export interface SceneEnvironment {
  readonly canvas: unknown
  readonly runtime: {
    readonly _vcmiMobileCommand: ResettableCommand
    readonly _vcmiMobilePointer: ResettableCommand
  }
  runFrame(timestamp: number): void
}

export interface BattlePoint {
  readonly x: number
  readonly y: number
}
