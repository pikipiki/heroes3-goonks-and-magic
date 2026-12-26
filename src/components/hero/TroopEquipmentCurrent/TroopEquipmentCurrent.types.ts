export interface TroopEquipmentItemView {
  readonly name: string
  readonly description: string
  readonly icon: number
  readonly removeLabel: string
  readonly removeDisabled: boolean
}

export interface TroopEquipmentCurrentView {
  readonly name: string
  readonly stats: string
  readonly emptyInstruction: string
  readonly equippedObject: TroopEquipmentItemView | undefined
}

export interface TroopEquipmentCurrentStore {
  readonly getSnapshot: () => TroopEquipmentCurrentView
  readonly subscribe: (notify: () => void) => () => void
}

export interface TroopEquipmentCurrentProps {
  readonly store: TroopEquipmentCurrentStore
}
