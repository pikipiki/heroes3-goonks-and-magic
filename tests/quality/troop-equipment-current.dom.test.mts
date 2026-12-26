import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import {
  paintEquippedTroop,
  releaseEquippedTroop,
} from '../../generated/web/troop-equipment-current.mjs'

import { disposeEquipmentPage } from '../../generated/web/troop-equipment-page.mjs'

import type { TroopEquipmentCurrentView } from '../../src/components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types'

const RUNTIME = vi.hoisted(() => ({
  disposeMaterialRoot: vi.fn(),
  showTroopEquipmentCurrent: vi.fn(),
  updateScreen: vi.fn((update: () => void) => update()),
}))

vi.mock('../../web/ui/mui-runtime.mjs', () => RUNTIME)

const TROOP: TroopEquipmentCurrentView = {
  name: 'Archer',
  stats: 'ATK 4',
  emptyInstruction: 'No item equipped.',
  equippedObject: undefined,
}

it('ignores an unused root and releases its presentation once after mount', () => {
  render('Equipment')

  const host = screen.getByText('Equipment')

  disposeEquipmentPage(host)
  releaseEquippedTroop(host)

  expect(RUNTIME.disposeMaterialRoot).not.toHaveBeenCalled()

  paintEquippedTroop(host, TROOP)
  releaseEquippedTroop(host)
  releaseEquippedTroop(host)

  expect(RUNTIME.showTroopEquipmentCurrent).toHaveBeenCalledOnce()
  expect(RUNTIME.disposeMaterialRoot).toHaveBeenCalledExactlyOnceWith(
    host,
    false,
  )
})
