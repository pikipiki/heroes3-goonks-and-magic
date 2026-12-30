export interface ArmyTransferBoundary {
  commands: readonly unknown[]
  acknowledge: { resolve: () => void }
}
