export interface BattleActionBridge {
  calls: readonly unknown[]
  pointers: readonly unknown[]
  receipts: readonly unknown[]
  acknowledge(): void
}

export type BattleActionFixture = Omit<BattleActionBridge, 'acknowledge'> & {
  acknowledge: (() => void) | undefined
  errors: string[]
}
