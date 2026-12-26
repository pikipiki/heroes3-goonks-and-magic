import type {
  TroopEquipmentCurrentStore,
  TroopEquipmentCurrentView,
} from '../components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types.js'

export interface TroopEquipmentPresentation {
  readonly store: TroopEquipmentCurrentStore
  readonly replace: (view: TroopEquipmentCurrentView) => void
}
