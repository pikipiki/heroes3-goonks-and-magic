import { vi } from 'vitest'

export const unit = (unitId, name, count) => ({ id: unitId, name, count })

export function armies() {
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

export function mountArmy(renderArmyPanel, options = {}) {
  const body = document.createElement('div')
  document.body.append(body)
  const callbacks = {
    onMove: vi.fn(),
    onTransferAll: vi.fn(),
    onInfo: vi.fn(),
    onManage: vi.fn(),
    onUpgradeAll: vi.fn(),
    onMessage: vi.fn(),
  }
  const view = renderArmyPanel({
    body,
    armies: armies(),
    portrait: (troop) => `<img alt="${troop.name}">`,
    foldActions: true,
    ...callbacks,
    ...options,
  })
  const slot = (army, index) =>
    view.querySelector(`[data-army="${army}"][data-slot="${index}"]`)
  const status = () => view.querySelector('.army-selection').textContent
  return { body, panel: view, slot, status, ...callbacks }
}
