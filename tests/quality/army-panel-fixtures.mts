import { vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'

import type {
  ArmyPanel,
  ArmyPanelOptions,
} from '../../src/browser/army-panel.mts'
import type { Army, ArmyUnit } from '../../src/browser/army-slot.mts'
import type { MountedArmy } from './army-panel-fixtures.types.mts'

export const unit: (unitId: number, name: string, count: number) => ArmyUnit = (
  unitId,
  name,
  count,
) => ({ id: unitId, name, count })

export function armies(): Army[] {
  return [
    {
      id: 1,
      name: 'Garrison',
      slots: [unit(10, 'Pikemen', 12), null, unit(11, 'Archers', 1)],
    },
    {
      id: 2,
      name: 'Hero "Orrin"',
      slots: [unit(10, 'Pikemen', 3)],
    },
  ]
}

function imageFor(troop: ArmyUnit): HTMLImageElement {
  const image = document.createElement('img')
  image.alt = troop.name

  return image
}

export function mountArmy(
  renderArmyPanel: (options: ArmyPanelOptions) => ArmyPanel,
  options: Partial<ArmyPanelOptions> = {},
): MountedArmy {
  const body = document.createElement('div')
  document.body.append(body)
  const callbacks = {
    onMove: vi.fn<NonNullable<ArmyPanelOptions['onMove']>>(),
    onTransferAll: vi.fn<NonNullable<ArmyPanelOptions['onTransferAll']>>(),
    onInfo: vi.fn<NonNullable<ArmyPanelOptions['onInfo']>>(),
    onManage: vi.fn<NonNullable<ArmyPanelOptions['onManage']>>(),
    onUpgradeAll: vi.fn<NonNullable<ArmyPanelOptions['onUpgradeAll']>>(),
    onMessage: vi.fn<NonNullable<ArmyPanelOptions['onMessage']>>(),
  }
  const view = renderArmyPanel({
    body,
    armies: armies(),
    portrait: imageFor,
    ...callbacks,
    ...options,
  })
  const slot: (army: number, index: number) => HTMLButtonElement | null = (
    army,
    index,
  ) =>
    view.querySelector<HTMLButtonElement>(
      `[data-army="${army}"][data-slot="${index}"]`,
    )
  const status: () => string | null = () =>
    required(view.querySelector('.army-selection'), 'army selection status')
      .textContent
  return { body, panel: view, slot, status, ...callbacks }
}
