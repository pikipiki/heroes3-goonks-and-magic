import type {
  SharedDeviceGame,
  SharedDeviceState,
} from './shared-device-steps.types.mjs'

export interface SharedBattleState extends SharedDeviceState {
  readonly activeStack?: number
  readonly spellTargeting?: boolean
  readonly canAct?: boolean
}

export interface BattleTurn extends SharedBattleState {
  readonly battleUnits: readonly {
    readonly stackId: number
    readonly occupied: readonly number[]
  }[]
}

export interface SharedBattleGame extends SharedDeviceGame {
  prepare(
    message:
      { readonly file: string } | { readonly pointer: readonly number[] },
  ): Promise<void>
  state(): SharedDeviceState
  reach(
    label: string,
    accepted: (state: SharedBattleState) => boolean | undefined,
  ): Promise<SharedBattleState>
  turns(): number
  settle(): Promise<void>
  finish(): void
  close(): Promise<void>
}
