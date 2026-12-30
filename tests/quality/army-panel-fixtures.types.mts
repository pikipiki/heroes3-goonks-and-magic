import type { Mock } from 'vitest'
import type {
  ArmyPanel,
  ArmyPanelOptions,
} from '../../src/browser/army-panel.mts'

type ArmyPanelCallbacks = Pick<
  ArmyPanelOptions,
  | 'onMove'
  | 'onTransferAll'
  | 'onInfo'
  | 'onManage'
  | 'onUpgradeAll'
  | 'onMessage'
>

type ArmyPanelMocks = {
  [Action in keyof ArmyPanelCallbacks]-?: Mock<
    NonNullable<ArmyPanelCallbacks[Action]>
  >
}

export interface MountedArmy extends ArmyPanelMocks {
  body: HTMLDivElement
  panel: ArmyPanel
  slot: (army: number, index: number) => HTMLButtonElement | null
  status: () => string | null
}
